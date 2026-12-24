import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanDefaultHumanoidRom as Range } from "@automovie/human";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  AutoMovieHumanSide as Side,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IArmSwivelKey } from "../human-goals/IArmSwivelKey";
import { rotateSwivelPole } from "../human-goals/rotateSwivelPole";
import { solveArmSwivelConstraint } from "../human-goals/solveArmSwivelConstraint";
import { motionFailure } from "../motion/motionFailure";
import type { IArmTrack } from "./IArmTrack";
import type { ICustodyAction } from "./ICustodyAction";
import type { IFrameKey } from "./IFrameKey";
import type { IHold } from "./IHold";
import { heldFrame } from "./heldFrame";
import { prepareHoldPath } from "./prepareHoldPath";
import { prepareRigidPath } from "./prepareRigidPath";

export function prepareHeldMove(
  context: ICustodyAction,
  hold: IHold,
  part: Extract<IHumanAction.Part, { type: "custodyMove" | "moveHeld" | "custodyShare" }>,
): IAutoMovieResult<null, IAutoMovieCompilerFinding, null> {
  const { times, row, rigs, base } = context;
  const { path, frame, orientation } = part.props;
  const first: number | undefined = path[0] && times.get(path[0].time);
  if (first === undefined) return motionFailure("motion.custody", "timing", hold.prop,
    "a named first pose", "The prop path has no bound opening key.");
  const start: number = part.type === "custodyShare" ? first : row.entry;
  const owner: Reader.ISubject | undefined = base(row.performer, {
    filmSecond: start,
  });
  const entry: Frame | null | undefined = owner &&
    heldFrame(hold, owner, start, rigs);
  if (!entry || !owner) return motionFailure("motion.custody", "reference", hold.prop,
    "a displayed grip at entry", "The prop's entered frame cannot be measured.");
  if (part.type !== "custodyShare") {
    const lead: Side | undefined = part.type === "moveHeld"
      ? part.held.side
      : part.props.lead;
    const support = part.props.support;
    const opposite: Side | undefined = part.type === "custodyMove"
      ? part.props.support?.side
      : support && hold.grips.find((g) => g.site === support.site)?.side;
    if ((part.type === "moveHeld" && part.held.performer !== row.performer) ||
        !hold.grips.some((g) => g.side !== opposite && (!lead || lead === g.side) && g.start <= start) ||
        (support && (!opposite || opposite === lead ||
          !hold.grips.some((g) => g.side === opposite && g.site === support.site && g.start <= first))))
      return motionFailure("motion.custody", "reference", hold.prop,
        "the entered lead and supporting grips", "A requested hand is not on the named handle.");
    if (part.props.turnsAbout || part.props.recourse?.length || part.props.upright ||
        (support && (support.freedom.type !== "fixed" || support.end !== undefined ||
          (support.start !== undefined && times.get(support.start) !== first))))
      return motionFailure("motion.custody", "service", hold.prop,
        "fixed grips for the complete move", "This move needs a changing grasp or a body solve.");
  }
  const ownBodyFrame = (frame.type === "site" || frame.type === "link") &&
    (!frame.entity || frame.entity === row.performer);
  const relative: boolean = (frame.type === "root" &&
    (!frame.entity ||
    frame.entity === row.performer)) ||
    ownBodyFrame;
  if (!relative && frame.type !== "world")
    return motionFailure("motion.custody", "service", frame.type,
      "a world or performer frame", "The path needs a separate moving carrier.");
  const entered: Frame = relative
    ? Rigid.prepareRelative(owner.root)(entry)
    : entry;
  const world = frame.type === "world"
    ? Rigid.prepareCompose(frame.transform)
    : undefined;
  const keys: IFrameKey[] = [];
  if (first > start) keys.push({ time: start, pose: entered });
  for (const key of path) {
    const time: number | undefined = times.get(key.time);
    if (time === undefined || time < start) return motionFailure("motion.custody", "timing", key.time,
      "a placed action instant", "The key is outside the held interval.");
    if (key.against) return motionFailure("motion.custody", "service", key.against.site,
      "a measured surface contact", "This key needs a contact offset.");
    let pose: Frame;
    if ("type" in key.pose) {
      const at = time === start
        ? owner
        : base(row.performer, { filmSecond: time });
      if (!at) return motionFailure("motion.custody", "reference", key.time,
        "a performer at the key", "The path frame cannot be read.");
      const result = context.resolve(key.pose, entry, hold.prop, at, time);
      if (!result.success) return result;
      pose =
        relative ? Rigid.prepareRelative(at.root)(result.value) : result.value;
    } else if (ownBodyFrame) {
      const at = time === start
        ? owner
        : base(row.performer, { filmSecond: time });
      if (!at) return motionFailure("motion.custody", "reference", key.time,
        "a performer at the key", "The path frame cannot be read.");
      const ref = context.resolve(frame, entry, hold.prop, at, time);
      if (!ref.success) return ref;
      pose =
        Rigid.prepareRelative(at.root)(Rigid.prepareCompose(ref.value)(key.pose));
    } else pose = world ? world(key.pose) : key.pose;
    const a = pose.rotation, b = entered.rotation;
    if (time === start && (pose.position.x !== entered.position.x || pose.position.y !== entered.position.y ||
        pose.position.z !== entered.position.z ||
        (!(a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w) &&
         !(a.x === -b.x && a.y === -b.y && a.z === -b.z && a.w === -b.w))))
      return motionFailure("motion.custody", "conflict", hold.prop, "a continuous entry pose",
        "The first key would teleport the held prop.");
    keys.push({ time, pose });
  }
  if (orientation === "upright" && (relative || keys.some(({ pose }) =>
      pose.rotation.x !== 0 || pose.rotation.z !== 0)))
    return motionFailure("motion.custody", "service", hold.prop,
      "level world keys", "These keys do not establish an upright path.");
  let carry: IHold["paths"][number]["carry"];
  let solvedBend: IArmTrack["bend"];
  let solvedCollar: IArmTrack["collar"];
  if (
    part.type !== "custodyShare" &&
    !part.props.support &&
    hold.grips.length === 1 &&
    keys.length >= 2
  ) {
    const grip = hold.grips[0]!;
    const rig = rigs.get(row.performer);
    const socket = rig?.sites.get(
      grip.side === "left" ? "gripLeft" : "gripRight",
    );
    const fit = rig?.skeleton && rig.human
      ? prepareLimbFit(rig, `${grip.side}Arm`)
      : null;
    const elbow = Index[`${grip.side}LowerArm`];
    if (rig?.skeleton && rig.resolve && socket && fit) {
      const parent = Rigid.prepareParent(socket.frame);
      const propWorld = (actor: Reader.ISubject, pose: Frame): Frame =>
        relative ? Rigid.prepareCompose(actor.root)(pose) : pose;
      const wristAt = (actor: Reader.ISubject, pose: Frame): Frame =>
        parent(Rigid.prepareCompose(propWorld(actor, pose))(grip.local));
      const prevBend = hold.paths.at(-1)?.bend;
      const solveAt = (
        actor: Reader.ISubject,
        pose: Frame,
        instant?: Reader.IInstant,
      ) => {
        const gripWorld = Rigid.prepareCompose(propWorld(actor, pose))(
          grip.local,
        );
        const wrist = parent(gripWorld);
        const elbowBone = actor.bones![elbow]!;
        const fallbackPole = Rigid.preparePoint(actor.root)(
          elbowBone.worldPosition,
        );
        const pole = (instant &&
          prevBend?.(instant, actor, gripWorld)) ??
          fallbackPole;
        return fit(
          actor.root,
          actor.motion?.pose ?? { skeleton: rig.skeleton!.id, root: null, joints: [] },
          actor.bones!,
          {
            point: wrist.position,
            rotation: wrist.rotation,
            bend: pole,
            reach: "exact",
            contact: socket.frame.position,
          },
          row.action,
        );
      };
      if (keys[0]!.time < keys[1]!.time && keys[1]!.time <= row.interval.end) {
        const closeOwner = base(row.performer, {
          filmSecond: keys[1]!.time,
          side: "left",
        });
        const sameRoot = closeOwner !== undefined &&
          V.distance(owner.root.position, closeOwner.root.position) <= 1e-6 &&
          Q.angle(owner.root.rotation, closeOwner.root.rotation) <= 1e-6;
        if (
          (relative ||
          (first > start &&
          sameRoot)) &&
          owner.bones?.[elbow] &&
          closeOwner?.bones?.[elbow]
        ) {
          const opening = solveAt(owner, keys[0]!.pose, {
            filmSecond: keys[0]!.time,
          });
          const closure = opening.success
            ? solveAt(closeOwner, keys[1]!.pose)
            : undefined;
          if (opening.success && closure?.success) {
            carry = { start: keys[0]!.time, end: keys[1]!.time,
              opening: opening.value.pose, closure: closure.value.pose };
            if (prevBend) solvedBend = prevBend;
          }
        }
      }
      // Check every authored key (plus early chord samples when spatial travel
      // runs from entry) at phi = 0. Only invoke the coupled swivel/collar
      // solver when default phi = 0 fails ROM or slight chord extension.
      const pathRead = prepareRigidPath(keys);
      const samples: { readonly time: number; readonly pose: Frame }[] = [];
      for (const k of keys) {
        if (k.time <= row.interval.end) samples.push(k);
      }
      if (pathRead) {
        const firstSeg = carry ? 1 : 0;
        for (let seg = firstSeg; seg + 1 < keys.length; ++seg) {
          const a = keys[seg]!;
          const b = keys[seg + 1]!;
          if (a.time >= b.time || b.time > row.interval.end) continue;
          const fracs = seg === 0
            ? [0.1, 0.2, 0.25, 0.3, 0.4, 0.5]
            : [0.25, 0.5, 0.75];
          for (const u of fracs) {
            const t = a.time + (b.time - a.time) * u;
            samples.push({ time: t, pose: pathRead(t) });
          }
        }
      }
      let anyFail = false;
      const swivelKeys: IArmSwivelKey[] = [];
      for (const s of samples) {
        const instant: Reader.IInstant = s.time === start
          ? { filmSecond: s.time }
          : { filmSecond: s.time, side: "left" };
        const actor = s.time === start
          ? owner
          : (base(row.performer, instant) ?? base(row.performer, { filmSecond: s.time }));
        if (!actor?.bones?.[elbow]) continue;
        const res = solveAt(
          actor,
          s.pose,
          s.time === start ? instant : undefined,
        );
        const nearLimit = res.success &&
          res.value.observation.positionErrorMetres > Film.FILM_REFINEMENT * 0.5;
        if (!res.success || nearLimit) anyFail = true;
        if (s.time > start || !res.success || nearLimit) {
          const w = wristAt(actor, s.pose);
          swivelKeys.push({
            instant,
            owner: actor,
            wrist: () => ({ success: true, value: w }),
            contact: socket.frame.position,
          });
        }
      }
      if (anyFail && swivelKeys.length > 0) {
        const contactBone = ownBodyFrame && frame.type === "site"
          ? rig.sites.get(frame.site)?.bone
          : undefined;
        let solved = solveArmSwivelConstraint({
          rig,
          row,
          side: grip.side,
          keys: swivelKeys,
          ...(contactBone ? { contactBone } : {}),
        });
        const { share } = Sampling.prepareMinimumJerk();
        const span = Math.max(1e-6, keys[1]!.time - start);
        const rampLen = Math.min(0.03, span * 0.15);
        const collarScale = (t: number): number => {
          if (t <= start) return 0;
          if (t >= start + rampLen) return 1;
          return share((t - start) / rampLen);
        };
        let collarSolved: { readonly flexion: number; readonly abduction: number } | undefined;
        if (!solved.success) {
          const collarBone = `${grip.side}Shoulder` as const;
          const collarJoint = rig.skeleton.bones.find(
            (item) => item.bone === collarBone,
          );
          const collarRange = collarJoint?.constraint ?? Range[collarBone];
          const skeletonId = rig.skeleton.id;
          const resolve = rig.resolve;
          if (collarJoint && collarRange?.flexion && collarRange.abduction) {
            const scales = new Map<Reader.ISubject, number>();
            for (const k of swivelKeys)
              scales.set(k.owner, collarScale(k.instant.filmSecond));
            const withCollar = solveArmSwivelConstraint({
              rig,
              row,
              side: grip.side,
              keys: swivelKeys,
              ...(contactBone ? { contactBone } : {}),
              extra: {
                seed: [0, 0],
                project: ([f, a]) => [
                  Math.max(
                    collarRange.flexion!.min,
                    Math.min(collarRange.flexion!.max, f!),
                  ),
                  Math.max(
                    collarRange.abduction!.min,
                    Math.min(collarRange.abduction!.max, a!),
                  ),
                ],
                applyPose: (actor, [f, a]) => {
                  const s = scales.get(actor) ?? 1;
                  const fl = f! * s;
                  const ab = a! * s;
                  const basePose = actor.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] };
                  if (fl === 0 && ab === 0 && actor.bones)
                    return { pose: basePose, bones: actor.bones };
                  const adjusted: IAutoMoviePose = {
                    ...basePose,
                    joints: [
                      ...basePose.joints.filter((j) => j.bone !== collarBone),
                      { bone: collarBone, flexion: fl, abduction: ab, twist: 0 },
                    ],
                  };
                  return { pose: adjusted, bones: resolve(adjusted) };
                },
              },
            });
            if (withCollar.success) {
              solved = withCollar;
              if (withCollar.value.extra.length === 2 &&
                  (withCollar.value.extra[0] !== 0 ||
                    withCollar.value.extra[1] !== 0)) {
                collarSolved =
                  { flexion: withCollar.value.extra[0]!, abduction: withCollar.value.extra[1]! };
              }
            }
          }
        }
        if (solved.success) {
          const swivelDeg = solved.value.swivelDegrees;
          solvedBend = (_instant, actor, gripFrame) =>
            rotateSwivelPole(actor, grip.side, parent(gripFrame).position, swivelDeg);
          if (collarSolved) {
            solvedCollar = (instant) => {
              const s = collarScale(instant.filmSecond);
              return s === 0 ? undefined : { flexion: collarSolved.flexion * s, abduction: collarSolved.abduction * s };
            };
            if (carry) carry = { ...carry, collar: true };
          }
        }
      }
    }
  }
  return prepareHoldPath(
    hold,
    row,
    keys,
    relative,
    base,
    carry,
    solvedBend,
    solvedCollar,
  );
}
