import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionHumanMeeting,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { placeMeeting } from "../human-goals/placeMeeting";
import { rotateSwivelPole } from "../human-goals/rotateSwivelPole";
import { solveArmSwivelConstraint } from "../human-goals/solveArmSwivelConstraint";
import { motionFailure } from "../motion/motionFailure";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IHold } from "./IHold";
import { gripFrame } from "./gripFrame";
import { heldFrame } from "./heldFrame";
import { prepareApproach } from "./prepareApproach";
import { prepareHeldStages } from "./prepareHeldStages";
import { prepareHoldPath } from "./prepareHoldPath";
import { prepareRigidPath } from "./prepareRigidPath";
import { selectLiftGrip } from "./selectLiftGrip";

export function prepareHandover(
  context: ICustodyAction,
  givePart: Give,
  receiveRow: Reader.IAction,
  receivePart: Receive,
  hold: IHold,
  custody: Reader.ICustody[],
  close: (hold: IHold, time: number) => void,
  terminal: number,
): IAutoMovieResult<{ readonly receiverHold?: IHold }, IAutoMovieCompilerFinding, null> {
  const { row: giveRow, times: giveTimes, props, rigs, arms, base } = context;
  const { prop, side: giveSide, meeting } = givePart.props;
  if (prop === undefined) {
    return motionFailure(
      "motion.custody",
      "service",
      giveRow.action,
      "a staged prop for handover",
      "A mimed pass has no prop custody to transfer.",
    );
  }
  const outcome = givePart.props.outcome ?? "transfer";
  const recvOutcome = receivePart.props.outcome ?? "transfer";
  if (receivePart.props.prop !== prop || recvOutcome !== outcome) {
    return motionFailure(
      "motion.custody",
      "conflict",
      prop,
      "matching handover prop and outcome across both roles",
      "The giver and receiver disagree on the handover prop or outcome.",
    );
  }
  const recvTimes = new Map(
    receiveRow.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const giveStart = giveRow.entry;
  const giveContact = giveTimes.get(givePart.props.time ?? "contact");
  const giveRelease = giveTimes.get(givePart.props.release ?? "release");
  const giveEnd = giveRow.interval.end;
  const recvStart = receiveRow.entry;
  const recvContact = recvTimes.get(receivePart.props.time ?? "contact");
  const recvRelease = recvTimes.get(receivePart.props.release ?? "release");
  const recvEnd = receiveRow.interval.end;
  if (giveContact === undefined || giveRelease === undefined ||
      recvContact === undefined || recvRelease === undefined ||
      giveStart > giveContact || giveContact > giveRelease || giveRelease > giveEnd ||
      recvStart > recvContact || recvContact > recvRelease || recvRelease > recvEnd) {
    return motionFailure(
      "motion.custody",
      "timing",
      prop,
      "ordered handover approach, contact, release and withdrawal instants",
      "The handover clock is incomplete or reversed.",
    );
  }
  const lead = hold.grips.find(
    (g) => g.side === giveSide && g.start <= giveStart,
  );
  if (!lead) {
    return motionFailure(
      "motion.custody",
      "reference",
      prop,
      "a held prop in the giving hand",
      "The giving hand does not hold this prop at entry.",
    );
  }
  const giveOwnerStart = base(giveRow.performer, { filmSecond: giveStart });
  const giveOwnerContact = base(giveRow.performer, { filmSecond: giveContact });
  const giveOwnerRelease = base(giveRow.performer, { filmSecond: giveRelease });
  const entryPose = giveOwnerStart &&
    heldFrame(hold, giveOwnerStart, giveStart, rigs);
  if (!giveOwnerStart || !giveOwnerContact || !giveOwnerRelease || !entryPose) {
    return motionFailure(
      "motion.custody",
      "reference",
      prop,
      "a posed giver across the handover",
      "The giving hand has no measured frame.",
    );
  }

  const framesList = Object.values(meeting.frames);
  const firstFrame = meeting.frames.giver ?? framesList[0];
  const share = firstFrame?.meeting;
  if (!share || "elbows" in share) {
    return motionFailure(
      "motion.custody",
      "service",
      prop,
      "an ordinary handover meeting",
      "The handover meeting has no supported placement law.",
    );
  }
  const [roleA, roleB] = share.roles;
  if (!roleA || !roleB) {
    return motionFailure(
      "motion.custody",
      "reference",
      prop,
      "two meeting roles",
      "The handover meeting does not name both participants.",
    );
  }
  const giverRole = roleA.subject === giveRow.performer ? roleA : roleB;
  const recvRole = giverRole === roleA ? roleB : roleA;

  let meetingPropFrame: Frame;
  if (share.at) {
    const resolved = context.resolve(
      share.at,
      entryPose,
      prop,
      giveOwnerContact,
      giveContact,
    );
    if (!resolved.success) return resolved;
    meetingPropFrame = resolved.value;
  } else {
    const goalCtx: IGoalContext = {
      rigs,
      props,
      declarations: new Map(props.declarations.map((p) => [p.id, p])),
      actors: new Set([giveRow.performer, receiveRow.performer]),
      driven: new Map(),
      terminal,
      base,
    };
    const placement: Pick<IAutoMovieMotionHumanMeeting.ISharePlacement, "roll"> & {
      readonly height: NonNullable<IAutoMovieMotionHumanMeeting.ISharePlacement["height"]>;
      readonly facing: NonNullable<IAutoMovieMotionHumanMeeting.ISharePlacement["facing"]>;
    } = {
      height: share.placement?.height ?? "waist",
      facing: share.placement?.facing ?? "medial",
      ...(share.placement?.roll !== undefined ? { roll: share.placement.roll } : {}),
    };
    const placed = placeMeeting(
      goalCtx,
      giveContact,
      placement,
      giverRole,
      recvRole,
      "grip",
    );
    if (!placed) {
      return motionFailure(
        "motion.custody",
        "reach",
        prop,
        "two reachable hands on the handover band",
        "The handover needs two measured arms and a shared reachable height band.",
      );
    }
    meetingPropFrame = { position: placed[0].position, rotation: Q.identity() };
  }

  const giveRig = rigs.get(giveRow.performer);
  const giveSocket = giveRig?.sites.get(
    giveSide === "left" ? "gripLeft" : "gripRight",
  );
  if (!giveRig || !giveSocket || giveSocket.bone !== `${giveSide}Hand`) {
    return motionFailure(
      "motion.custody",
      "reference",
      giveSide,
      "a measured grip socket on the giving hand",
      "The giving hand has no registered grip socket.",
    );
  }
  const giveParent = Rigid.prepareParent(giveSocket.frame);

  // Solve giver swivel (and prop yaw when meeting.at is auto-placed).
  let giveSwivelDeg = 0;
  let giveReleasePose: IAutoMoviePose | undefined;
  if (giveRig.human && giveRig.skeleton && giveRig.resolve) {
    const yawCandidates = share.at
      ? [0]
      : [0, 90, -90, 180, 45, -45, 135, -135];
    const turnY = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
    let admitted = false;
    for (const yawDeg of yawCandidates) {
      const candidateProp: Frame = yawDeg === 0
        ? meetingPropFrame
        : {
            position: meetingPropFrame.position,
            rotation: Q.multiply(turnY(yawDeg), meetingPropFrame.rotation),
          };
      const targetWrist = giveParent(
        Rigid.prepareCompose(candidateProp)(lead.local),
      );
      const keys = [
        {
          instant: { filmSecond: giveContact },
          owner: giveOwnerContact,
          wrist: () => ({ success: true as const, value: targetWrist }),
          contact: giveSocket.frame.position,
        },
      ];
      if (giveRelease > giveContact) {
        keys.push({
          instant: { filmSecond: giveRelease },
          owner: giveOwnerRelease,
          wrist: () => ({ success: true as const, value: targetWrist }),
          contact: giveSocket.frame.position,
        });
      }
      const solved = solveArmSwivelConstraint({
        rig: giveRig,
        row: giveRow,
        side: giveSide,
        keys,
      });
      if (solved.success) {
        meetingPropFrame = candidateProp;
        giveSwivelDeg = solved.value.swivelDegrees;
        admitted = true;
        break;
      }
    }
    const targetWrist = giveParent(
      Rigid.prepareCompose(meetingPropFrame)(lead.local),
    );
    const fit = prepareLimbFit(giveRig, `${giveSide}Arm`);
    const elbow = giveOwnerRelease.bones?.[Index[`${giveSide}LowerArm`]];
    if (fit && giveOwnerRelease.bones && elbow) {
      const bend = admitted && giveSwivelDeg !== 0
        ? (rotateSwivelPole(giveOwnerRelease, giveSide, targetWrist.position, giveSwivelDeg)
          ?? Rigid.preparePoint(giveOwnerRelease.root)(elbow.worldPosition))
        : Rigid.preparePoint(giveOwnerRelease.root)(elbow.worldPosition);
      const fitted = fit(
        giveOwnerRelease.root,
        giveOwnerRelease.motion?.pose ?? { skeleton: giveRig.skeleton.id, root: null, joints: [] },
        giveOwnerRelease.bones,
        {
          point: targetWrist.position,
          rotation: targetWrist.rotation,
          bend,
          reach: "exact",
          contact: giveSocket.frame.position,
        },
        giveRow.action,
      );
      if (fitted.success) giveReleasePose = fitted.value.pose;
    }
  }
  const giveBend = giveSwivelDeg !== 0
    ? (_instant: Reader.IInstant, actor: Reader.ISubject, gripWorld: Frame) =>
        rotateSwivelPole(
          actor,
          giveSide,
          giveParent(gripWorld).position,
          giveSwivelDeg,
        )
    : undefined;

  if (outcome === "decline" || outcome === "withdraw") {
    const giveKeys: IFrameKey[] = [
      { time: giveStart, pose: entryPose },
      { time: giveContact, pose: meetingPropFrame },
    ];
    if (giveRelease > giveContact)
      giveKeys.push({ time: giveRelease, pose: meetingPropFrame });
    if (giveEnd > giveRelease)
      giveKeys.push({ time: giveEnd, pose: entryPose });
    const moved = prepareHoldPath(
      hold,
      giveRow,
      giveKeys,
      false,
      base,
      undefined,
      giveBend,
    );
    if (!moved.success) return moved;
    hold.requiredUntil = Math.max(hold.requiredUntil, giveEnd);

    if (
      outcome === "withdraw" &&
      recvStart < recvContact &&
      recvContact < recvEnd
    ) {
      const recvSide = receivePart.props.side;
      const recvRig = rigs.get(receiveRow.performer);
      const recvStartOwner = base(receiveRow.performer, {
        filmSecond: recvStart,
      });
      const recvContactOwner = base(receiveRow.performer, {
        filmSecond: recvContact,
      });
      const recvEndOwner = base(receiveRow.performer, {
        filmSecond: recvEnd,
        side: "left",
      });
      const openGrip = recvStartOwner &&
        gripFrame(rigs, recvStartOwner, recvSide);
      const closeGrip = recvEndOwner && gripFrame(rigs, recvEndOwner, recvSide);
      const recvShoulder = recvContactOwner?.bones?.[Index[`${recvSide}UpperArm`]];
      if (
        recvRig &&
        recvStartOwner &&
        recvContactOwner &&
        recvEndOwner &&
        openGrip &&
        closeGrip &&
        recvShoulder
      ) {
        const shWorld = Rigid.preparePoint(recvContactOwner.root)(
          recvShoulder.worldPosition,
        );
        const toShoulder = V.subtract(shWorld, meetingPropFrame.position);
        const dist = V.length(toShoulder);
        const setback = 0.05;
        const stopPos = dist > 1e-6
          ? V.addScaled(
              meetingPropFrame.position,
              V.scale(toShoulder, 1 / dist),
              setback,
            )
          : meetingPropFrame.position;
        const stopFrame: Frame = {
          position: stopPos,
          rotation: openGrip.rotation,
        };
        const recvContext: ICustodyAction = {
          ...context,
          row: receiveRow,
          times: recvTimes,
        };
        const approached = prepareApproach(
          recvContext,
          recvSide,
          recvStart,
          recvContact,
          stopFrame,
          recvContactOwner,
        );
        if (!approached.success) return approached;
        const backRead = prepareRigidPath([
          { time: recvContact, pose: stopFrame },
          { time: recvEnd, pose: closeGrip },
        ])!;
        const recvFit = recvRig.human && recvRig.skeleton
          ? prepareLimbFit(recvRig, `${recvSide}Arm`)
          : null;
        const recvGrip = recvRig.sites.get(
          recvSide === "left" ? "gripLeft" : "gripRight",
        );
        const recvElbow = recvContactOwner.bones?.[Index[`${recvSide}LowerArm`]];
        let stopPose: IAutoMoviePose | undefined;
        if (recvFit && recvGrip && recvContactOwner.bones && recvElbow) {
          const w = Rigid.prepareParent(recvGrip.frame)(stopFrame);
          const fitted = recvFit(
            recvContactOwner.root,
            recvContactOwner.motion?.pose ?? { skeleton: recvRig.skeleton!.id, root: null, joints: [] },
            recvContactOwner.bones,
            {
              point: w.position,
              rotation: w.rotation,
              bend: Rigid.preparePoint(recvContactOwner.root)(
                recvElbow.worldPosition,
              ),
              reach: "exact",
              contact: recvGrip.frame.position,
            },
            receiveRow.action,
          );
          if (fitted.success) stopPose = fitted.value.pose;
        }
        const exitPose = recvEndOwner.motion?.pose ??
          (recvRig.skeleton &&
          { skeleton: recvRig.skeleton.id, root: null, joints: [] });
        arms.push({
          performer: receiveRow.performer,
          side: recvSide,
          action: receiveRow.action,
          start: recvContact,
          end: recvEnd,
          carry: stopPose && exitPose
            ? {
                start: recvContact,
                end: recvEnd,
                opening: stopPose,
                closure: exitPose,
              }
            : undefined,
          at: (instant) => backRead(instant.filmSecond),
        });
      }
    }
    return { success: true, value: {} };
  }

  // Transfer outcome: giver brings prop to meeting, holds through release, then returns empty hand.
  const giveKeys: IFrameKey[] = [
    { time: giveStart, pose: entryPose },
    { time: giveContact, pose: meetingPropFrame },
  ];
  if (giveRelease > giveContact)
    giveKeys.push({ time: giveRelease, pose: meetingPropFrame });
  const movedGive = prepareHoldPath(
    hold,
    giveRow,
    giveKeys,
    false,
    base,
    undefined,
    giveBend,
  );
  if (!movedGive.success) return movedGive;
  close(hold, giveRelease);

  if (giveEnd > giveRelease) {
    const giveExitOwner = base(giveRow.performer, {
      filmSecond: giveEnd,
      side: "left",
    });
    const exitGrip = giveExitOwner && gripFrame(rigs, giveExitOwner, giveSide);
    if (!giveExitOwner || !exitGrip) {
      return motionFailure(
        "motion.custody",
        "reference",
        giveSide,
        "a return posture for the giving hand",
        "The giving hand has no exit frame.",
      );
    }
    const releaseGrip = Rigid.prepareCompose(meetingPropFrame)(lead.local);
    const readBack = prepareRigidPath([
      { time: giveRelease, pose: releaseGrip },
      { time: giveEnd, pose: exitGrip },
    ])!;
    const closure = giveExitOwner.motion?.pose ??
      (giveRig.skeleton &&
      { skeleton: giveRig.skeleton.id, root: null, joints: [] });
    arms.push({
      performer: giveRow.performer,
      side: giveSide,
      action: giveRow.action,
      start: giveRelease,
      end: giveEnd,
      carry: giveReleasePose && closure
        ? {
            start: giveRelease,
            end: giveEnd,
            opening: giveReleasePose,
            closure,
          }
        : undefined,
      at: (instant) => readBack(instant.filmSecond),
    });
  }

  // Receiver grasps the named free site at recvContact and executes any post-take stages.
  const recvSide = receivePart.props.side;
  const recvSite = receivePart.props.site;
  if (!recvSite) {
    return motionFailure(
      "motion.custody",
      "reference",
      prop,
      "a receiving handle site on the prop",
      "The receiver must name a handle to grasp.",
    );
  }
  const rawRecv = props.sites.get(prop)?.get(recvSite);
  const recvSocketName = recvSide === "left" ? "gripLeft" : "gripRight";
  const recvRig = rigs.get(receiveRow.performer);
  const recvGrip = recvRig?.sites.get(recvSocketName);
  if (!rawRecv || !recvRig || !recvGrip || recvGrip.bone !== `${recvSide}Hand`) {
    return motionFailure(
      "motion.custody",
      "reference",
      recvSite,
      "an oriented receiving handle and hand socket",
      "The receiving handle or grip socket is missing.",
    );
  }
  const recvOwnerContact = base(receiveRow.performer, {
    filmSecond: recvContact,
  });
  const recvOwnerRelease = base(receiveRow.performer, {
    filmSecond: recvRelease,
  });
  if (!recvOwnerContact || !recvOwnerRelease) {
    return motionFailure(
      "motion.custody",
      "reference",
      receiveRow.performer,
      "a posed receiver across the handover",
      "The receiver has no measured posture.",
    );
  }
  const recvContext: ICustodyAction = {
    ...context,
    row: receiveRow,
    times: recvTimes,
  };
  const recvKeys: IFrameKey[] = [{ time: recvContact, pose: meetingPropFrame }];
  if (recvRelease > recvContact)
    recvKeys.push({ time: recvRelease, pose: meetingPropFrame });
  const recvAff = props.participants?.get(prop)?.affordances?.find(
    (a) => a.id === recvSite,
  );
  const opposed = recvAff?.kind === "handle" && recvAff.symmetry === "none" &&
    (recvAff.grip === "hook" ||
      recvAff.grip === "two-hand" ||
      recvAff.grip === "precision" ||
      recvAff.grip === "power");
  if (receivePart.props.stages?.length) {
    const staged = prepareHeldStages(
      recvContext,
      recvOwnerRelease,
      prop,
      meetingPropFrame,
      recvRelease,
      receivePart.props.stages,
      opposed ? recvSite : undefined,
    );
    if (!staged.success) return staged;
    for (let i = 1; i < staged.value.length; ++i)
      recvKeys.push(staged.value[i]!);
  }

  let recvHandle: Frame = rawRecv;
  let recvFitted: IAutoMoviePose | undefined;
  let recvSwivelDeg: number | undefined;
  let recvCarry: IHold["paths"][number]["carry"];
  const solids = props.participants?.get(prop)?.shapes;
  const solid = solids?.length === 1 ? solids[0] : undefined;
  const ball = recvAff?.kind === "handle" && recvAff.symmetry === "round" &&
    recvAff.aperture !== undefined && solid?.kind === "sphere" &&
    Math.abs(recvAff.aperture - 2 * solid.radius) <= 1e-6 &&
    V.distance(rawRecv.position, solid.transform.position) <= 1e-6;
  const diameter = recvAff?.kind === "handle" && recvAff.symmetry === "round" &&
    recvAff.aperture !== undefined && recvAff.aperture > 0 && !ball
    ? recvAff.aperture : undefined;
  const precision = (recvAff?.grip === "precision" ||
    recvAff?.grip === "lateral") &&
    (recvAff.symmetry === "round" || recvAff.symmetry === "half");
  const idxBone = recvOwnerContact.bones?.[Index[`${recvSide}IndexProximal`]];
  const litBone = recvOwnerContact.bones?.[Index[`${recvSide}LittleProximal`]];
  const measuredBreadth = idxBone && litBone
    ? V.distance(idxBone.worldPosition, litBone.worldPosition) * 1.25
    : undefined;
  const handBreadth = recvRig.measures?.get("handBreadth") ?? measuredBreadth;
  const maxAlong = diameter !== undefined && recvAff?.length !== undefined &&
    handBreadth !== undefined && handBreadth > 0 && recvAff.length > handBreadth
    ? (recvAff.length - handBreadth) / 2 : undefined;

  if (recvRig.human && recvRig.skeleton && recvRig.resolve &&
      (diameter !== undefined ||
        ball ||
        opposed ||
        precision ||
        recvKeys.some((
        k,
      ) => k.carrySocket))) {
    const choice = selectLiftGrip(
      recvContext,
      recvRig,
      recvSide,
      recvOwnerContact,
      recvGrip.frame,
      rawRecv,
      recvKeys,
      !!ball,
      diameter,
      !!opposed,
      precision && recvAff?.symmetry === "round",
      undefined,
      maxAlong,
    );
    if (choice.status === "missingEvidence") {
      return motionFailure(
        "motion.custody",
        "reference",
        choice.target,
        "complete articulated bones for receiving grip",
        choice.reason,
        ["site"],
        {
          termination: "missingEvidence",
          witness: { task: `handoverReceive:${recvSite}` },
        },
      );
    }
    if (choice.status === "undecided") {
      return motionFailure("motion.custody", "reach", recvSite,
        "an admissible receiving grip through the handover",
        `The receiving arm cannot hold ${recvSite} through the handover (${choice.reason}).`, ["site"],
        {
          termination: choice.termination ?? "exhausted",
          witness: choice.witness ?? {
            filmSecond: choice.keyTime,
            task: `handoverReceive:${recvSite}`,
            ...(choice.positionErrorMetres > 0 ? { positionMetres: choice.positionErrorMetres } : {}),
            ...(choice.romExcessDegrees > 0 ? { romExcessDegrees: choice.romExcessDegrees } : {}),
            iterations: choice.triedCandidates,
          },
        });
    }
    if (choice.status === "admitted") {
      recvHandle = choice.handle;
      recvFitted = choice.poses[0];
      recvSwivelDeg = choice.swivelDeg;
      const lastStage = receivePart.props.stages?.at(-1);
      if (lastStage?.type === "goal" &&
          (lastStage.goal.target.type === "proportional" ||
            (lastStage.goal.target.type === "place" &&
              lastStage.goal.target.name === "carry")) &&
          choice.poses.length === recvKeys.length && recvKeys.length >= 2) {
        recvCarry = {
          start: recvKeys.at(-2)!.time,
          end: recvKeys.at(-1)!.time,
          opening: choice.poses.at(-2)!,
          closure: choice.poses.at(-1)!,
        };
      }
    }
  }
  const recvParent = Rigid.prepareParent(recvGrip.frame);
  const recvBend = recvSwivelDeg !== undefined
    ? (_instant: Reader.IInstant, actor: Reader.ISubject, gripWorld: Frame) =>
        rotateSwivelPole(
          actor,
          recvSide,
          recvParent(gripWorld).position,
          recvSwivelDeg!,
        )
    : undefined;
  const targetRecvFrame = Rigid.prepareCompose(meetingPropFrame)(recvHandle);
  const approached = prepareApproach(
    recvContext,
    recvSide,
    recvStart,
    recvContact,
    targetRecvFrame,
    recvOwnerContact,
    recvFitted,
    recvBend,
  );
  if (!approached.success) return approached;

  const placedKeys = recvKeys.some((k) => k.carrySocket)
    ? recvKeys.map((k) =>
        k.carrySocket
          ? { ...k, pose: Rigid.prepareParent(recvHandle)(k.carrySocket) }
          : k,
      )
    : recvKeys;
  const receiverHold: IHold = {
    index: custody.length,
    prop,
    performer: receiveRow.performer,
    grips: [
      {
        side: recvSide,
        site: recvSite,
        local: recvHandle,
        start: recvContact,
        end: terminal,
      },
    ],
    paths: [],
    requiredUntil: recvEnd,
  };
  if (placedKeys.length >= 2) {
    const movedRecv = prepareHoldPath(
      receiverHold,
      receiveRow,
      placedKeys,
      false,
      base,
      recvCarry,
      recvBend,
    );
    if (!movedRecv.success) return movedRecv;
  }
  custody.push({
    interval: { start: recvContact, end: terminal },
    prop,
    carrier: receiveRow.performer,
    site: recvSocketName,
    bone: recvGrip.bone,
    moving: false,
    frame: Rigid.inverse(recvHandle),
  });
  return { success: true, value: { receiverHold } };
}
type Give = Extract<IHumanAction.Part, { type: "custodyGive" }>;

type Receive = Extract<IHumanAction.Part, { type: "custodyReceive" }>;
