import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
  IAutoMovieAffordance,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanGraspTarget } from "../grasp-target/HumanGraspTarget";
import { motionHumanHeld } from "../compose/motionHumanHeld";
import { prepareCloseHumanGrip } from "../grasp-target/prepareCloseHumanGrip";
import { prepareHumanArmAnglesAngles } from "../arm-placement/prepareHumanArmAnglesAngles";
import { prepareHumanArmTargetFromWrist } from "../arm-placement/prepareHumanArmTargetFromWrist";
import { prepareHumanGraspHand } from "../grasp-target/prepareHumanGraspHand";
import { trajectoryArmGoal } from "../arm-placement/trajectoryArmGoal";
import { preparePickUpPostureShoulder } from "../prop-handling/preparePickUpPostureShoulder";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_DEPTH";
import { HUMAN_ARM_CLEARANCE_DIGITS } from "../arm-clearance/HUMAN_ARM_CLEARANCE_DIGITS";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import {
  preparePlaceHumanHandSurface,
} from "../hand-placement/preparePlaceHumanHandSurface";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { readHumanArmFrameGrid } from "../arm-trajectory/readHumanArmFrameGrid";
import { readHumanArmObstacleBones } from "../arm-clearance/obstacles/readHumanArmObstacleBones";
import type { IWardrobeFootClock } from "./IWardrobeFootClock";
import type { IWardrobeFootKeyPose } from "./IWardrobeFootKeyPose";
import type { IWardrobeFootPreparation } from "./IWardrobeFootPreparation";
import { prepareWardrobeFootArmRoom } from "./prepareWardrobeFootArmRoom";
import { prepareWardrobeFootBend } from "./prepareWardrobeFootBend";
import { prepareWardrobeFootPlacedBend } from "./prepareWardrobeFootPlacedBend";
import { prepareWardrobeFootCrossing } from "./prepareWardrobeFootCrossing";
import { prepareWardrobeFootFront } from "./prepareWardrobeFootFront";
import {
  prepareWardrobeFootHandEnvelope,
} from "./prepareWardrobeFootHandEnvelope";
import { prepareWardrobeFootHeldArm } from "./prepareWardrobeFootHeldArm";
import { prepareWardrobeFootPullRoll } from "./prepareWardrobeFootPullRoll";
import { retainWardrobeFootGrip } from "./retainWardrobeFootGrip";
import { type IWardrobeFootMaterialWitness, wardrobeFootMaterial } from "./wardrobeFootMaterial";
import { prepareFootwearTime } from "./prepareFootwearTime";
import type { IWardrobeFootPassage } from "./IWardrobeFootPassage";
import type { IWardrobeFootPresentation } from "./IWardrobeFootPresentation";
import type { IWardrobeFootprint } from "./IWardrobeFootprint";
import { WARDROBE_FOOT_PHASES } from "./WARDROBE_FOOT_PHASES";
import { wardrobeFootPassage } from "./wardrobeFootPassage";
import { wardrobeFootPresentations } from "./wardrobeFootPresentations";
import type { IWardrobePropParams } from "../apparel/hands/IWardrobePropParams";
import { WARDROBE_GRIP_MISS } from "../apparel/hands/WARDROBE_GRIP_MISS";
import { wardrobeContact } from "../apparel/hands/wardrobeContact";
import { wardrobeAffordanceFrame } from "../apparel/hands/wardrobeAffordanceFrame";
import { wardrobeOpeningMidpoint } from "../apparel/hands/wardrobeOpeningMidpoint";
import { prepareWardrobeBone } from "../apparel/hands/prepareWardrobeBone";
import { prepareWardrobeGrip } from "../apparel/hands/prepareWardrobeGrip";
import { prepareWardrobeHandPath } from "../apparel/hands/prepareWardrobeHandPath";
import { prepareWardrobeGripRoll } from "../apparel/hands/prepareWardrobeGripRoll";
import { createWardrobeRefusal } from "../apparel/hands/createWardrobeRefusal";
import { readWardrobeAffordance } from "../apparel/hands/readWardrobeAffordance";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { prepareFrameRead } from "../hand-placement/human-hand/prepareFrameRead";
import { preparePoint as humanHandPreparePoint } from "../hand-placement/human-hand/preparePoint";
import { prepareArm as autoMovieMotionHumanAuditTanglePrepareArm } from "../collider-audit/auto-movie-motion-human-audit-tangle/prepareArm";

/** Prepare the shoe pose and grip keys before admitting their continuous path. */
export function prepareWardrobeFoot(
  context: IAutoMovieMotionHumanActionContext<IWardrobePropParams>,
  side: AutoMovieHumanSide,
  hand: AutoMovieHumanSide,
  remove: boolean,
  clock?: IWardrobeFootClock,
): IWardrobeFootPreparation {
  const { body, entry, params }: typeof context = context;
  const opposite: AutoMovieHumanoidBone =
    side === "left" ? "rightFoot" : "leftFoot";
  if (
    context.carrier !== undefined ||
    entry.base.kind !== "seated" ||
    entry.base.seat === undefined ||
    entry.base.seat.astride === true ||
    !entry.supports.some(
      (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        contact.kind === "seat",
    ) ||
    !entry.supports.some(
      (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        contact.part === opposite && contact.kind === "plant",
    )
  )
    throw createWardrobeRefusal(
      "base",
      entry.base.kind,
      "footwear exchange needs a stationary chair and an opposite foot plant",
    );
  if (remove && entry.holds[hand] !== undefined)
    throw createWardrobeRefusal(
      "hand",
      hand,
      "clear the hand that removes the footwear",
    );
  // Fix a presentation using the actual supports and grip keys, then admit
  // its motion over time. OMPL PathSimplifier::reduceVertices likewise asks
  // checkMotion before accepting a path between selected states
  // (src/ompl/geometric/src/PathSimplifier.cpp, 8aac764d, BSD-3-Clause).
  const reader: IAutoMovieMotionHumanPropReader = context.prop(params.prop);
  const opening: IAutoMovieAffordance = readWardrobeAffordance(
    reader.prop,
    "opening",
    "aperture",
  );
  const wear: IAutoMovieAffordance = readWardrobeAffordance(
    reader.prop,
    "wear",
    "socket",
  );
  const middle: IAutoMovieVector3 = wardrobeOpeningMidpoint(opening).position;
  if (middle.y <= wear.frame.translation.y)
    throw createWardrobeRefusal(
      "opening",
      opening.id,
      "the heel seat must lie below the actual opening",
    );
  const aperture = {
    left: middle.x - opening.width! / 2 + AIR / 4,
    right: middle.x + opening.width! / 2 - AIR / 4,
    rear: middle.z - opening.height! / 2 + AIR / 2,
    front: middle.z + opening.height! / 2 - AIR / 2,
  };
  const pull: IAutoMovieAffordance = readWardrobeAffordance(
    reader.prop,
    "hold",
    "handle",
  );
  const picked: IAutoMovieMotionHumanHeld.IHeld | undefined = remove
    ? undefined
    : motionHumanHeld(context, hand, params.prop);
  // The rear pull stays in the shell's clearance geometry. A round grip
  // permits turning at the selected site. Static entries without a recorded
  // hand attachment use the historical rear-pull default.
  const heldSite: IAutoMovieAffordance | undefined =
    picked === undefined
      ? undefined
      : picked.site !== undefined
        ? readWardrobeAffordance(reader.prop, picked.site, "handle")
        : entry.holdSites?.[hand] === undefined
          ? pull
          : undefined;
  const round: IAutoMovieAffordance | undefined =
    heldSite?.symmetry === "round" &&
    (picked?.axialRoll ??
      (picked?.grip ?? heldSite.grip ?? "power") === "power")
      ? heldSite
      : undefined;
  const fixed: boolean = picked !== undefined && round === undefined;
  // Where the hand grips the footwear: putting on, where it holds it;
  // taking off, the heel counter's side it takes.
  const pickedParent: ReturnType<
    typeof AutoMovieEngineRigidTransform.prepareParent
  > | undefined =
    picked === undefined
      ? undefined
      : AutoMovieEngineRigidTransform.prepareParent(picked.frame);
  const gripSite: IAutoMovieVector3 = humanHandPrepareOffset(body, hand, "grip")()
    .point;
  const wristAt: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(gripSite);
  const frameOf: ReturnType<typeof prepareGripFrame> | undefined = remove
    ? prepareGripFrame(context, reader.prop, hand, gripSite)
    : undefined;
  const foot: AutoMovieHumanoidBone =
    side === "left" ? "leftFoot" : "rightFoot";
  const gripOf: ReturnType<typeof prepareWardrobeGrip> =
    prepareWardrobeGrip(body, hand);
  const footBone: ReturnType<typeof prepareWardrobeBone> =
    prepareWardrobeBone(body, foot);
  const limb: "leftArm" | "rightArm" =
    hand === "left" ? "leftArm" : "rightArm";
  const armGoal: ReturnType<typeof prepareHumanArmTargetFromWrist> =
    prepareHumanArmTargetFromWrist(gripSite);
  const prepareHeldBend: ReturnType<typeof prepareWardrobeFootPlacedBend> =
    prepareWardrobeFootPlacedBend(body, hand);
  const roll: ReturnType<typeof prepareWardrobeGripRoll> =
    prepareWardrobeGripRoll(body, hand);
  const rest: ReturnType<ReturnType<typeof prepareHumanArmAnglesAngles>> =
    prepareHumanArmAnglesAngles(hand)(entry.pose);
  const elbowBone: AutoMovieHumanoidBone = `${hand}LowerArm`;
  const handBone: AutoMovieHumanoidBone = `${hand}Hand`;
  const entryGrip = prepareFrameRead(body, hand, "grip", "relaxed");
  const entryBones = body.poseResolution.prepareBones([
    ...entryGrip.requiredBones(),
    elbowBone,
  ]);
  let restingArm: IRestingArm | undefined;
  function readRest(): IRestingArm {
    if (restingArm !== undefined) return restingArm;
    const bones: IAutoMovieResolvedBones = entryBones.map(entry.pose);
    restingArm = {
      grip: {
        position: entryGrip.read(bones).point,
        rotation: bones[AutoMovieEngineBoneIndex[handBone]]!.worldRotation,
      },
      elbow: bones[AutoMovieEngineBoneIndex[elbowBone]]!.worldPosition,
    };
    return restingArm;
  }
  const handEnvelope = prepareWardrobeFootHandEnvelope(body, hand, entry.pose);
  const heldHeight: number | undefined =
    picked === undefined
      ? undefined
      : handEnvelope.height(
          AutoMovieEngineRigidTransform.prepareCompose(readRest().grip)(
            picked.frame,
          ),
        );
  function atWrist(
    shoe: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanHand.IWrist {
    const grip: IAutoMovieRigidTransform =
      pickedParent === undefined ? frameOf!(shoe).frame : pickedParent(shoe);
    return wristAt(grip.position, grip.rotation);
  }
  const passage: ReturnType<typeof wardrobeFootPassage> = wardrobeFootPassage(
    context,
    side,
    hand,
    remove,
    {
      opening,
      wear,
      pull,
      fingerHeight: (shoe, wrist, rolled): number => {
        if (heldHeight !== undefined && !rolled) return heldHeight;
        return handEnvelope.height(shoe, {
          position: wrist.point,
          rotation: wrist.rotation,
        });
      },
      wrist: atWrist,
      ...(round !== undefined
        ? { clearWrist: prepareWardrobeFootPullRoll(body, side, round) }
        : {}),
    },
    fixed ? retainWardrobeFootGrip(entry.posture, entry.pose, hand) : entry.posture,
  );
  const crossBodyBounds =
    hand === side ? undefined : prepareWardrobeFootCrossing(context, hand);
  const crossBodyFront =
    remove || crossBodyBounds === undefined
      ? undefined
      : prepareWardrobeFootFront(body);
  const crossBodyArmRoom =
    crossBodyFront === undefined ? undefined : prepareWardrobeFootArmRoom(body, hand);
  const resolve = prepareResolveHumanPosture(body);
  const readBones = preparePoseBones(body);
  const gripPoint = humanHandPreparePoint(body, hand, "grip");
  const depth = autoMovieMotionHumanAuditTanglePrepareArm(body, hand, {
    segments: [`${hand}UpperArm`, elbowBone, handBone],
    obstacles: readHumanArmObstacleBones(),
    allowance: HUMAN_ARM_TRAJECTORY_DEPTH,
  });
  let entryWear: IAutoMovieRigidTransform | undefined;
  let nearest: AutoMovieMotionHumanRefusal | undefined;
  let nearestKey: AutoMovieMotionHumanRefusal | undefined;
  let openingRefusal: AutoMovieMotionHumanRefusal | undefined;
  let material: ReturnType<typeof wardrobeFootMaterial> | undefined;
  let heldArm: ReturnType<typeof prepareWardrobeFootHeldArm> | undefined;
  const presentations = wardrobeFootPresentations(side, hand);
  // Certify the admitted presentations in rank order until one holds, as the
  // Fallbacks container of MoveIt Task Constructor tries its children in
  // order until one yields a solution (core/src/container.cpp:Fallbacks,
  // moveit_task_constructor 8762fae, BSD-3-Clause). Floor presentations are
  // admitted in reach-reserve order and ranked two at a time; a raised
  // presentation follows only when none certifies, and the refusal is the
  // nearest measured miss among them all.
  const floor = reachable(presentations);
  for (let next: number = 0; next < floor.length; ) {
    const pair: {
      candidate: IWardrobeFootPreparation;
      presentation: IWardrobeFootPresentation;
    }[] = [];
    while (next < floor.length && pair.length < 2) {
      const { footing, presentation } = floor[next++]!;
      try {
        pair.push({ candidate: present(footing), presentation });
      } catch (error: unknown) {
        remember(error, true);
      }
    }
    if (pair.length === 2 && ranks(pair[1]!.candidate, pair[0]!.candidate))
      pair.reverse();
    for (const { candidate, presentation } of pair) {
      const shown: IWardrobeFootPreparation | undefined =
        certified(straightened(candidate, presentation)) ??
        certified(candidate);
      if (shown !== undefined) return shown;
    }
  }
  if (hand === side && (fixed || remove))
    for (const lean of ["auto", "range"] as const) {
      const raised = presentations.map((presentation) => ({
        ...presentation, lean, raised: true,
      }));
      for (const { footing } of reachable(raised)) {
        if (!footing.raised) continue;
        let candidate: IWardrobeFootPreparation;
        try {
          candidate = present(footing);
        } catch (error: unknown) {
          remember(error, true);
          continue;
        }
        const shown: IWardrobeFootPreparation | undefined = certified(candidate);
        if (shown !== undefined) return shown;
      }
    }
  throw (nearestKey ?? nearest ?? openingRefusal)!;

  // Whether one admitted presentation ranks before another: the smaller heel
  // yaw, or the shallower arm tangle when either has none.
  function ranks(
    a: IWardrobeFootPreparation,
    b: IWardrobeFootPreparation,
  ): boolean {
    return a.heelYaw !== undefined && b.heelYaw !== undefined
      ? Math.abs(a.heelYaw) < Math.abs(b.heelYaw)
      : a.depth < b.depth;
  }

  // The presentation again at its own heel yaw, when that turns the heel less.
  function straightened(
    candidate: IWardrobeFootPreparation,
    presentation: IWardrobeFootPresentation,
  ): IWardrobeFootPreparation | undefined {
    if (
      candidate.heelYaw === undefined ||
      Math.abs(candidate.heelYaw) <= AutoMovieEngineRomTolerance
    )
      return undefined;
    try {
      const corrected = present(
        checked(passage(presentation, candidate.heelYaw)),
        true,
      );
      return Math.abs(corrected.heelYaw ?? 0) < Math.abs(candidate.heelYaw)
        ? corrected
        : undefined;
    } catch (error: unknown) {
      remember(error);
      return undefined;
    }
  }

  // The candidate with its shown plan certified once, or none when it refuses.
  function certified(
    candidate: IWardrobeFootPreparation | undefined,
  ): IWardrobeFootPreparation | undefined {
    if (candidate === undefined) return undefined;
    try {
      const show = candidate.certify();
      return { ...candidate, certify: () => show };
    } catch (error: unknown) {
      remember(error, true);
      return undefined;
    }
  }

  function reachable(options: readonly IWardrobeFootPresentation[]): {
    footing: IWardrobeFootPassage;
    presentation: IWardrobeFootPresentation;
  }[] {
    const candidates: ReturnType<typeof reachable> = [];
    for (const presentation of options)
      try {
        candidates.push({ footing: checked(passage(presentation)), presentation });
      } catch (error: unknown) {
        remember(error);
      }
    return candidates.sort(
      (left, right) => right.footing.reachReserve - left.footing.reachReserve,
    );
  }

  function checked(footing: IWardrobeFootPassage): IWardrobeFootPassage {
    // Measure the fitted foot in the footwear's frame before any arm work.
    const room: IWardrobeFootprint = footing.footprint();
    if (
      room.min.x < aperture.left ||
      room.max.x > aperture.right ||
      room.min.z < aperture.rear ||
      room.max.z > aperture.front
    )
      throw createWardrobeRefusal(
        "opening",
        params.prop,
        "the footwear opening cannot clear the selected foot",
      );
    return footing;
  }

  function remember(error: unknown, key: boolean = false): void {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    if (error.kind === "affordance" && error.axis === "opening") {
      openingRefusal ??= error;
      return;
    }
    if (error.kind !== "reach") throw error;
    if (key) {
      if (nearestKey === undefined || nearer(error, nearestKey)) nearestKey = error;
    } else if (nearest === undefined || nearer(error, nearest)) nearest = error;
  }

  // The donning or removal on one presentation of the foot.
  function present(
    passage: IWardrobeFootPassage,
    corrected: boolean = false,
  ): IWardrobeFootPreparation {
    const fixedAttachment: boolean = fixed || (passage.raised && remove);
    const fixedFrame: Pick<IAutoMovieHumanLimbGoal, "freedom"> | undefined =
      fixedAttachment ? { freedom: { type: "fixed" } } : undefined;
    const crossingBounds = crossBodyBounds ??
      (passage.raised ? prepareWardrobeFootCrossing(context, hand) : undefined);
    const bodyFront = crossBodyFront ??
      (passage.raised ? prepareWardrobeFootFront(body) : undefined);
    const armRoom = crossBodyArmRoom ??
      (passage.raised ? prepareWardrobeFootArmRoom(body, hand) : undefined);
    // The footwear and the working leg are checked on every passage, on the
    // floor as well as raised.
    const checkMaterial: ReturnType<typeof wardrobeFootMaterial> =
      (material ??= wardrobeFootMaterial(context, hand, side, reader.prop));
    const natural: IAutoMovieMotionHumanActionPlan = passage.plan;
    const raised: number = event(natural, "footRaised");
    const lowering: number = event(natural, "footLowering");
    const wait: number = lowering - raised;
    const grip: number = raised + wait * WARDROBE_FOOT_PHASES.grip;
    const suggested: IWardrobeFootClock = {
      opening: raised + wait * WARDROBE_FOOT_PHASES.pass,
      clear: raised + wait * WARDROBE_FOOT_PHASES.finish,
      end: natural.end,
    };
    const write: (time: number) => number =
      clock === undefined
        ? (time: number): number => time
        : prepareFootwearTime(suggested, clock);
    const base: IAutoMovieMotionHumanActionPlan =
      clock === undefined
        ? natural
        : placeFootwearBase(
            natural,
            clock.end,
            write,
            prepareFootwearTime(clock, suggested),
          );
    const holdStart: number = write(raised);
    const lowerTime: number = write(lowering);
    const gripTime: number = write(grip);
    const passTime: number = clock?.opening ?? suggested.opening;
    const finish: number = clock?.clear ?? suggested.clear;
    const transition: number = write(passage.transition);
    // Before seating, the carried shoe can turn with the hand while staying
    // attached. The seating attitude is exact while the foot uses the opening.
    const firstLocked: number = passage.raised && !remove ? passTime : gripTime;
    const lastLocked: number = passage.raised && remove ? passTime : finish;
    const fixedAt = (time: number) =>
      firstLocked <= time && time <= lastLocked ? fixedFrame : undefined;
    const atWork: IAutoMovieMotionHumanPosture = passage.worn;
    const seated: IAutoMovieRigidTransform = passage.placed;
    // The hand where the entry shows it, clear of the body: the seat holds the
    // body still, so the upright trunk at the action's start and end shows it
    // there again. A grip read on the leaned trunk at the entry's arm angles
    // lies where that arm sinks into the hips.
    const resting: IRestingArm = readRest();
    // A worn foot determines the approach frame without asking the hand that
    // will take over.
    const wornOffset: IAutoMovieRigidTransform | undefined = remove
      ? (entryWear ??= AutoMovieEngineRigidTransform.prepareRelative(
          passage.entryFoot,
        )(reader.frame(context.offset - 1e-6)))
      : undefined;
    const worn: IAutoMovieRigidTransform =
      wornOffset === undefined
        ? seated
        : AutoMovieEngineRigidTransform.prepareCompose(footBone(atWork))(
            wornOffset,
          );
    if (
      remove &&
      (AutoMovieEngineVector3.distance(worn.position, seated.position) >
        WARDROBE_GRIP_MISS ||
        AutoMovieEngineQuaternion.angle(worn.rotation, seated.rotation) >
          Math.PI / 12)
    )
      throw createWardrobeRefusal(
        "opening",
        params.prop,
        "the named prop is not fitted to the selected foot",
      );
    const removal = frameOf?.(worn);
    const removalGrip: IAutoMovieRigidTransform | undefined = removal?.frame;
    const closed = passage.raised && removal !== undefined
      ? prepareCloseHumanGrip(body, hand, removal.grip)(
          wristAt(removal.frame.position, removal.frame.rotation),
          (reader.prop.shapes ?? []).map((shape) => ({ shape, frame: worn })),
          Object.fromEntries(Object.entries(entry.posture.joints).filter(
            ([bone]) => bone.startsWith(hand) && HUMAN_ARM_CLEARANCE_DIGITS.test(bone),
          )),
        ).joints
      : undefined;
    const digitRows = Object.entries(closed ?? {}).map(
      ([bone, [flexion, abduction, twist]]) => ({
        bone: bone as AutoMovieHumanoidBone, flexion, abduction, twist,
      }),
    );
    const digitBones = new Set(digitRows.map(({ bone }) => bone));
    function gripping(pose: IAutoMoviePose): IAutoMoviePose {
      return closed === undefined ? pose : {
        ...pose,
        joints: [...pose.joints.filter(({ bone }) => !digitBones.has(bone)), ...digitRows],
      };
    }
    let wornBend: ReturnType<typeof prepareHeldBend> | undefined;
    const bendWhenWorn: ReturnType<typeof prepareHeldBend> = (wrist) =>
      (wornBend ??= prepareHeldBend(atWork))(wrist);
    function armGrip(
      posture: IAutoMovieMotionHumanPosture,
      wrist: IAutoMovieMotionHumanHand.IWrist,
      bend: IAutoMovieVector3,
      pullContact?: Pick<IAutoMovieHumanLimbGoal, "contact" | "freedom">,
    ): IAutoMovieMotionHumanPosture {
      return {
        ...posture,
        limbs: {
          ...posture.limbs,
          [limb]: { ...armGoal(wrist, bend), ...pullContact },
        },
      };
    }
    const offset: IAutoMovieRigidTransform = picked?.frame ??
      (fixedAttachment
        ? AutoMovieEngineRigidTransform.prepareRelative(removalGrip!)(worn)
        : (() => {
        const wrist: IAutoMovieMotionHumanHand.IWrist = wristAt(
          removalGrip!.position,
          removalGrip!.rotation,
        );
        return AutoMovieEngineRigidTransform.prepareRelative(
          gripOf(armGrip(atWork, wrist, bendWhenWorn(wrist))),
        )(worn);
        })());
    const rolledWrist: IAutoMovieMotionHumanHand.IWrist | undefined =
      passage.rolledWrist;
    const rolledOffset: IAutoMovieRigidTransform | undefined =
      rolledWrist === undefined
        ? undefined
        : AutoMovieEngineRigidTransform.prepareRelative({
            position: AutoMovieEngineVector3.add(
              rolledWrist.point,
              AutoMovieEngineQuaternion.rotateVector(
                rolledWrist.rotation,
                gripSite,
              ),
            ),
            rotation: rolledWrist.rotation,
          })(seated);
    const pullContact = (() => {
      if (round === undefined) return undefined;
      const inGrip: IAutoMovieRigidTransform =
        AutoMovieEngineRigidTransform.prepareCompose(rolledOffset ?? offset)(
          wardrobeAffordanceFrame(round),
        );
      return {
        contact: AutoMovieEngineVector3.add(gripSite, inGrip.position),
        freedom: {
          type: "cylinder" as const,
          axis: AutoMovieEngineQuaternion.rotateVector(inGrip.rotation, {
            x: 1,
            y: 0,
            z: 0,
          }),
        },
      };
    })();
    const pullAt =
      pullContact === undefined
        ? undefined
        : (time: number) =>
            gripTime <= time && time <= finish ? pullContact : undefined;
    const fit: ReturnType<typeof AutoMovieEngineRigidTransform.prepareParent> =
      rolledOffset === undefined && pickedParent !== undefined
        ? pickedParent
        : AutoMovieEngineRigidTransform.prepareParent(rolledOffset ?? offset);
    // Putting on, the hand sets the footwear down beside the foot, slides it
    // in under the hovering foot and holds it while the toes and then the
    // heel go in; taking off, it takes the heel counter's side while the heel
    // and then the toes come out, and slides the footwear out beside the
    // foot.
    const beside: IAutoMovieRigidTransform = fit(passage.beside);
    const taking: IAutoMovieRigidTransform = removalGrip ?? beside;
    const crossing: IAutoMovieRigidTransform = removalGrip ?? fit(seated);
    const terminal: IAutoMovieRigidTransform = remove ? beside : crossing;
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      seated.rotation,
      { x: 0, y: 0, z: 1 },
    );
    const bodyHeading: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading({ yaw: entry.posture.yaw, pitch: 0, roll: 0 }),
      { x: 0, y: 0, z: 1 },
    );
    const approach = prepareWardrobeHandPath(resting.grip, taking);
    const pass = prepareWardrobeHandPath(taking, crossing);
    const finishGrip = prepareWardrobeHandPath(crossing, terminal);
    const returnGrip = prepareWardrobeHandPath(terminal, resting.grip);
    // The body and its arm goal share a support pose during admission.
    let supports: Map<number, IAutoMovieMotionHumanPosture> | undefined =
      new Map();
    const approachLift =
      crossingBounds === undefined
        ? undefined
        : lifted(
            approach(holdStart / gripTime),
            resting.grip.rotation,
            holdStart,
          );
    const raisedRecovery =
      crossingBounds === undefined
        ? undefined
        : lifted(
            returnGrip((lowerTime - finish) / (base.end - finish)),
            terminal.rotation,
            lowerTime,
          );
    const clearedRecovery =
      crossBodyFront === undefined || raisedRecovery === undefined
        ? raisedRecovery
        : clearPlane(raisedRecovery, finish, lowerTime, bodyHeading);
    const recoveryLift =
      corrected && clearedRecovery !== undefined
        ? nearestRecovery(clearedRecovery)
        : clearedRecovery;
    const arrival =
      crossBodyFront === undefined || approachLift === undefined
        ? undefined
        : approachWaypoint(approachLift);
    const withdrawal =
      remove || recoveryLift === undefined
        ? undefined
        : prepareWithdrawal(terminal, recoveryLift);
    const riseBeforeGrip =
      approachLift === undefined
        ? (t: number): IAutoMovieRigidTransform => approach(t / gripTime)
        : prepareVia(resting.grip, approachLift, taking, 0, holdStart, gripTime);
    const arrive =
      arrival === undefined || approachLift === undefined
        ? undefined
        : prepareVia(
            approachLift,
            arrival.grip,
            taking,
            holdStart,
            arrival.time,
            gripTime,
          );
    const reach =
      arrive === undefined
        ? riseBeforeGrip
        : (t: number): IAutoMovieRigidTransform =>
            t < holdStart ? riseBeforeGrip(t) : arrive(t);
    const rejoin =
      recoveryLift === undefined
        ? (t: number): IAutoMovieRigidTransform =>
            returnGrip((t - finish) / (base.end - finish))
        : prepareVia(
            withdrawal?.grip ?? terminal,
            recoveryLift,
            resting.grip,
            withdrawal?.time ?? finish,
            lowerTime,
            base.end,
          );
    const releaseLift =
      withdrawal === undefined
        ? undefined
        : prepareWardrobeHandPath(terminal, withdrawal.grip);
    const retract =
      withdrawal === undefined
        ? rejoin
        : (t: number): IAutoMovieRigidTransform =>
            t < withdrawal.time
              ? releaseLift!((t - finish) / (withdrawal.time - finish))
              : rejoin(t);
    const heldGrip: IAutoMovieRigidTransform = (remove ? pass : finishGrip)(0);
    const heldWrist: IAutoMovieMotionHumanHand.IWrist = wristAt(
      heldGrip.position,
      heldGrip.rotation,
    );
    // Each leg of the hand's route holds from its start to the next one's.
    function target(t: number): IAutoMovieRigidTransform {
      if (t < gripTime) return reach(t);
      if (t < passTime)
        return remove ? heldGrip : pass((t - gripTime) / (passTime - gripTime));
      if (t < finish)
        return remove
          ? finishGrip((t - passTime) / (finish - passTime))
          : heldGrip;
      return retract(t);
    }
    function lifted(
      grip: IAutoMovieRigidTransform,
      rotation: IAutoMovieRigidTransform["rotation"],
      t: number,
      outboard: boolean = true,
    ): IAutoMovieRigidTransform {
      const wrist: IAutoMovieMotionHumanHand.IWrist = wristAt(
        grip.position,
        rotation,
      );
      // Move outboard of the trunk before crossing over the supporting leg.
      // The envelopes use the hand's preserved transport turn.
      const clearance = crossingBounds!(support(t));
      const room: number = Math.max(
        body.measure.forearmRadius,
        -handEnvelope.lowest(rotation),
      );
      const rise: number = Math.max(0, clearance.top + room - wrist.point.y);
      const upright: IAutoMovieVector3 = {
        ...grip.position,
        y: grip.position.y + rise,
      };
      if (!outboard) return { position: upright, rotation };
      const outwardRoom: number = Math.max(
        body.measure.forearmRadius,
        -handEnvelope.lowest(rotation, clearance.axis),
      );
      const outward: number = Math.max(
        0,
        clearance.outside +
          outwardRoom -
          AutoMovieEngineVector3.dot(wrist.point, clearance.axis),
      );
      return {
        position: AutoMovieEngineVector3.addScaled(
          upright,
          clearance.axis,
          outward,
        ),
        rotation,
      };
    }
    function prepareWithdrawal(
      from: IAutoMovieRigidTransform,
      across: IAutoMovieRigidTransform,
    ): IWardrobeFootFreeKey | undefined {
      const lift = lifted(from, from.rotation, finish, false);
      const outward = crossingBounds!(support(finish)).axis;
      const farSide = hand === side ? outward : AutoMovieEngineVector3.scale(outward, -1);
      // Raise the free hand on the working foot's side. Move it ahead of
      // the chest before crossing the body so the forearm need not fold back.
      const free: IAutoMovieRigidTransform = {
        ...lift,
        rotation: resting.grip.rotation,
      };
      const outside = bind(clearPlane(free, finish, lowerTime, farSide));
      if (!corrected && outside !== undefined && outside.room >= 0) return outside;
      const exit = bind(
        corrected ? clearPlane(free, finish, lowerTime, bodyHeading) : lift,
      );
      return outside !== undefined && outside.room > (exit?.room ?? -Infinity)
        ? outside
        : exit;

      function bind(
        grip: IAutoMovieRigidTransform,
      ): IWardrobeFootFreeKey | undefined {
        const leave: number = AutoMovieEngineVector3.distance(
          from.position,
          grip.position,
        );
        const rejoin: number = AutoMovieEngineVector3.distance(
          grip.position,
          across.position,
        );
        if (leave === 0 || rejoin === 0) return undefined;
        const time: number =
          finish + ((lowerTime - finish) * leave) / (leave + rejoin);
        const wrist = wristAt(grip.position, grip.rotation);
        return {
          time,
          grip,
          ...freeElbow(support(time), wrist, farSide),
        };
      }
    }
    function approachWaypoint(
      from: IAutoMovieRigidTransform,
    ): { time: number; grip: IAutoMovieRigidTransform } | undefined {
      const raised = lifted(taking, taking.rotation, gripTime, false);
      const grip = clearPlane(raised, holdStart, gripTime, bodyHeading);
      const enter = AutoMovieEngineVector3.distance(
        from.position,
        grip.position,
      );
      const leave = AutoMovieEngineVector3.distance(
        grip.position,
        taking.position,
      );
      if (enter === 0 || leave === 0) return undefined;
      return {
        time: holdStart + ((gripTime - holdStart) * enter) / (enter + leave),
        grip,
      };
    }
    function clearPlane(
      grip: IAutoMovieRigidTransform,
      start: number,
      end: number,
      axis: IAutoMovieVector3,
    ): IAutoMovieRigidTransform {
      const wrist = wristAt(grip.position, grip.rotation);
      const plane: number = Math.max(
        bodyFront!(support(start), axis),
        bodyFront!(support(end), axis),
      );
      const room: number = Math.max(
        body.measure.forearmRadius,
        -handEnvelope.lowest(grip.rotation, axis),
      );
      const advance: number = Math.max(
        0,
        plane + room - AutoMovieEngineVector3.dot(wrist.point, axis),
      );
      return {
        position: AutoMovieEngineVector3.addScaled(grip.position, axis, advance),
        rotation: grip.rotation,
      };
    }
    function nearestRecovery(grip: IAutoMovieRigidTransform): IAutoMovieRigidTransform {
      const at = support(lowerTime);
      const shoulder = preparePickUpPostureShoulder(context, hand)(at);
      const wrist = wristAt(grip.position, grip.rotation);
      const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
      const lateral = AutoMovieEngineVector3.cross(up, bodyHeading);
      const direction = crossingBounds!(at).axis;
      const away = AutoMovieEngineVector3.dot(lateral, direction) >= 0
        ? lateral
        : AutoMovieEngineVector3.scale(lateral, -1);
      // The closest wrist in the three clearance half-spaces is the
      // shoulder projected on their orthogonal axes.
      const difference = AutoMovieEngineVector3.subtract(wrist.point, shoulder);
      let near: IAutoMovieVector3 = shoulder;
      for (const axis of [up, bodyHeading, away])
        near = AutoMovieEngineVector3.addScaled(
          near,
          axis,
          Math.max(0, AutoMovieEngineVector3.dot(difference, axis)),
        );
      return {
        position: AutoMovieEngineVector3.add(
          near,
          AutoMovieEngineQuaternion.rotateVector(grip.rotation, gripSite),
        ),
        rotation: grip.rotation,
      };
    }
    function freeElbow(
      at: IAutoMovieMotionHumanPosture,
      wrist: IAutoMovieMotionHumanHand.IWrist,
      away: IAutoMovieVector3,
    ): Omit<IWardrobeFootFreeKey, "time" | "grip"> {
      const point = AutoMovieEngineVector3.add(
        wrist.point,
        AutoMovieEngineQuaternion.rotateVector(wrist.rotation, gripSite),
      );
      const outward = place(
        AutoMovieEngineVector3.addScaled(
          wrist.point,
          away,
          body.measure.upperArm,
        ),
      );
      if (outward.room >= 0) return outward;
      const natural = place(prepareHeldBend(at)(wrist));
      return outward.room > natural.room ? outward : natural;

      function place(
        bend: IAutoMovieVector3,
      ): Omit<IWardrobeFootFreeKey, "time" | "grip"> {
        const aimed = armGrip(at, wrist, bend);
        const pose = resolve(aimed).pose;
        const bones = readBones(pose);
        const miss = AutoMovieEngineVector3.distance(gripPoint(bones), point);
        return {
          bend,
          aimed,
          pose,
          bones,
          room: miss <= WARDROBE_GRIP_MISS ? armRoom!(bones) : -Infinity,
        };
      }
    }
    function support(t: number): IAutoMovieMotionHumanPosture {
      const known: IAutoMovieMotionHumanPosture | undefined = supports?.get(t);
      if (known !== undefined) return known;
      const at: IAutoMovieMotionHumanPosture = base.posture(t);
      supports?.set(t, at);
      return at;
    }
    function wristFor(
      grip: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanHand.IWrist {
      return grip === heldGrip
        ? { point: { ...heldWrist.point }, rotation: { ...heldWrist.rotation } }
        : wristAt(grip.position, grip.rotation);
    }
    const keys: readonly number[] = [
      ...new Set(
        approachLift === undefined
          ? [gripTime, passTime, transition, finish]
          : [
              holdStart,
              ...(arrival === undefined ? [] : [arrival.time]),
              gripTime,
              passTime,
              transition,
              finish,
              ...(withdrawal === undefined ? [] : [withdrawal.time]),
              lowerTime,
            ],
      ),
    ].sort((left, right) => left - right);
    const seatedTime: number = remove ? gripTime : finish;
    const slideStart: number = remove ? passTime : gripTime;
    const slideEnd: number = remove ? finish : passTime;
    const hovered = passage.hovered;
    const heldGuide: IAutoMovieVector3 | undefined =
      rolledOffset === undefined
        ? undefined
        : AutoMovieEngineVector3.scale(forward, -body.measure.upperArm);
    // Every fixed-attachment key needs a clear held arm, on the floor as well
    // as raised, as setFromIK admits an IK solution only through its validity
    // callback (moveit_core/robot_state/src/robot_state.cpp:
    // RobotState::setFromIK, moveit2 7c7fcaefc, BSD-3-Clause).
    const fitHeld = corrected || passage.raised || fixedAttachment
      ? (heldArm ??= prepareWardrobeFootHeldArm(body, hand))
      : undefined;
    let previousHeld: IAutoMovieMotionHumanArmClearance.IArm | undefined;
    let holdSeed: IAutoMovieSwivelSeed | undefined;
    let hoverBend: ReturnType<typeof prepareHeldBend> | undefined;
    const fittedKeys = keys.map((time) => {
      if (withdrawal !== undefined && time === withdrawal.time) return withdrawal;
      const grip = target(time);
      const wrist = wristFor(grip);
      const at = support(time);
      if (
        time === arrival?.time ||
        (bodyFront !== undefined && time === lowerTime)
      ) {
        const away =
          time === lowerTime
            ? bodyHeading
            : AutoMovieEngineVector3.scale(crossingBounds!(at).axis, -1);
        return { time, grip, ...freeElbow(at, wrist, away) };
      }
      // Keep the prepared held elbow as the toes and heel move past this grasp.
      const bend: IAutoMovieVector3 =
        heldGuide !== undefined && passTime <= time && time <= finish
          ? AutoMovieEngineVector3.add(wrist.point, heldGuide)
          : (time === seatedTime
              ? bendWhenWorn
              : hovered !== undefined &&
                  (time === slideStart || time === slideEnd)
                ? (hoverBend ??= prepareHeldBend(hovered()))
                : prepareHeldBend(at))(wrist);
      const heldContact = pullAt?.(time);
      const constraint = heldContact ?? fixedAt(time);
      const aimed = armGrip(at, wrist, bend, constraint);
      if (fitHeld !== undefined && constraint !== undefined) {
        const held = fitHeld(
          gripping(resolve(aimed).pose),
          aimed.limbs[limb]!,
          previousHeld,
          (pose) => {
            const bones = readBones(pose);
            return checkMaterial(bones, attached(bones, offset)) === undefined;
          },
        );
        if (held === undefined && !passage.raised)
          throw new AutoMovieMotionHumanRefusal({
            kind: "reach",
            axis: "hand",
            value: time,
            feasible: null,
            reason: `the held shoe has no clear ${hand} arm pose at ${time.toFixed(3)} s`,
            fix: "present the foot nearer the reaching arm",
          });
        if (held !== undefined) {
          previousHeld = held.angles;
          if (time === firstLocked) holdSeed = held.seed;
          const raw = armGrip(at, held.wrist, held.elbow, constraint);
          return {
            time,
            bend: held.elbow,
            grip,
            aimed: {
              ...raw,
              limbs: {
                ...raw.limbs,
                [limb]: { ...raw.limbs[limb]!, elbow: "placed" as const, seed: held.seed },
              },
            },
            pose: held.pose,
            bones: readBones(held.pose),
            ...(heldContact === undefined
              ? {}
              : { turn: pullTurn(grip.rotation, held.wrist.rotation, heldContact.freedom.axis) }),
          };
        }
      }
      return {
        time,
        bend,
        grip,
        aimed,
        pose: undefined,
        bones: undefined,
      };
    });
    const turns: IWardrobeFootTurn[] = fittedKeys.flatMap((key) =>
      "turn" in key && key.turn !== undefined
        ? [{ time: key.time, turn: key.turn }]
        : [],
    );
    const positionWrist = turns.length === 0 || pullContact === undefined
      ? undefined
      : prepareTurnWrist(pullContact.contact, pullContact.freedom.axis, [
          { time: arrival?.time ?? holdStart, turn: 0 },
          ...turns,
          { time: withdrawal?.time ?? lowerTime, turn: 0 },
        ]);
    const elbow = prepareWardrobeFootBend(fittedKeys, resting.elbow);
    // Keep the fitted key goals for admission. Between them the arm follows
    // the timed guide and the trajectory checks the actual posed supports.
    let samples: Map<number, IAutoMovieMotionHumanPosture> | undefined =
      new Map(fittedKeys.map(({ time, aimed }) => [time, aimed] as const));
    function posture(t: number): IAutoMovieMotionHumanPosture {
      const known: IAutoMovieMotionHumanPosture | undefined = samples?.get(t);
      if (known !== undefined) return known;
      const wrist = wristFor(target(t));
      const aimed: IAutoMovieMotionHumanPosture = armGrip(
        support(t),
        positionWrist?.(wrist, t) ?? wrist,
        elbow(t),
        pullAt?.(t) ?? fixedAt(t),
      );
      samples?.set(t, aimed);
      return aimed;
    }
    function preparePosture(
      channels?: readonly AutoMovieMotionHumanChannel[],
    ): IAutoMovieMotionHumanActionPlan.Read {
      return channels !== undefined && !channels.includes(limb)
        ? base.posture
        : posture;
    }
    // The posed hand on the footwear's grip at the exchange's instants, within
    // the wearable contact's tolerance (`WARDROBE_GRIP_MISS`, the check
    // `prepareVerifyWardrobeGrip` makes): a hand that cannot hold the grip where
    // the foot takes the footwear is a reach this body lacks, not a wrong
    // wearable.
    const posedKeys: IWardrobeFootKeyPose[] = [];
    let maximumDepth: number = 0;
    let heelYaw: number | undefined;
    for (const { time, grip, aimed, pose: fitted, bones: fittedBones } of fittedKeys) {
      const pose: IAutoMoviePose = fitted ?? resolve(aimed).pose;
      const bones: IAutoMovieResolvedBones = fittedBones ?? readBones(pose);
      const contact: IAutoMovieVector3 | undefined = pullAt?.(time)?.contact;
      const displayed: IAutoMovieVector3 =
        contact === undefined
          ? gripPoint(bones)
          : AutoMovieEngineRigidTransform.preparePoint(
              AutoMovieEngineRigidTransform.bone(
                bones[AutoMovieEngineBoneIndex[handBone]]!,
              ),
            )(contact);
      const asked: IAutoMovieVector3 =
        contact === undefined
          ? grip.position
          : AutoMovieEngineRigidTransform.preparePoint(grip)(
              AutoMovieEngineVector3.subtract(contact, gripSite),
            );
      const miss: number = AutoMovieEngineVector3.distance(displayed, asked);
      if (miss > WARDROBE_GRIP_MISS)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "hand",
          value: 1000 * miss,
          feasible: {
            kind: "range",
            minimum: 0,
            maximum: 1000 * WARDROBE_GRIP_MISS,
            unit: "mm",
          },
          reason: `the ${hand} hand cannot hold ${params.prop} ${remove ? "by its heel counter" : "as it holds it"} where the ${side} foot ${remove ? "leaves" : "enters"} it: the posed grip misses by ${(1000 * miss).toFixed(1)} mm at ${time.toFixed(3)} s`,
          fix: "work the footwear from a body that reaches its grip beside the heel: a lower seat, or the foot presented nearer the hand",
        });
      if (bodyFront !== undefined && time === finish && pullContact !== undefined) {
        const requestedAxis = AutoMovieEngineQuaternion.rotateVector(
          grip.rotation,
          pullContact.freedom.axis,
        );
        const reachedAxis = AutoMovieEngineQuaternion.rotateVector(
          bones[AutoMovieEngineBoneIndex[handBone]]!.worldRotation,
          pullContact.freedom.axis,
        );
        // Pivot the shoe and foot together toward the wrist's attained pull
        // line, leaving the heel on its seat throughout the yaw correction.
        heelYaw = (180 / Math.PI) * Math.atan2(
          AutoMovieEngineVector3.cross(requestedAxis, reachedAxis).y,
          requestedAxis.x * reachedAxis.x + requestedAxis.z * reachedAxis.z,
        );
      }
      maximumDepth = Math.max(maximumDepth, depth(bones));
      posedKeys.push({ time, grip, pose });
    }
    const beginHeld: number = bodyFront === undefined ? gripTime : holdStart;
    const endHeld: number = bodyFront === undefined ? finish : lowerTime;
    const knots: number[] = posedKeys
      .filter(({ time }) => beginHeld < time && time < endHeld)
      .map(({ time }) => time);
    const start: number = remove ? gripTime : 0;
    const end: number = remove ? base.end : finish;

    const removalSlide = remove
      ? prepareWardrobeHandPath(worn, passage.beside)
      : undefined;
    const shell: ((time: number) => IAutoMovieRigidTransform) | undefined =
      removalSlide !== undefined
        ? (time) => removalSlide((time - passTime) / (finish - passTime))
        : rolledOffset === undefined
          ? undefined
          : (time) =>
              AutoMovieEngineRigidTransform.prepareCompose(target(time))(
                rolledOffset,
              );
    const {
      share,
    }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function prepareContact(
      read: IAutoMovieMotionHumanActionPlan.Read,
      closureOffset: IAutoMovieRigidTransform,
    ): IAutoMovieMotionHumanContactWindow {
      const grip: IAutoMovieMotionHumanContactWindow = wardrobeContact(
        params.prop,
        hand,
        start / base.end,
        end / base.end,
      );
      if (fixedAttachment) return grip;
      const carry =
        shell === undefined
          ? undefined
          : AutoMovieEngineRigidTransform.prepareParent(closureOffset);
      return {
        ...grip,
        // The small round pull can roll and slide in the fingers as the shell
        // aligns to the foot. Once aligned the shell lies on its own admitted
        // frame, its attitude and its place, not on where the fitted hand lands
        // within its 10 mm, so the passage keeps the opening square to the foot
        // and the worn offset taken at `finish` is the seated frame itself.
        inHand: (
          ratio: number,
          grip?: IAutoMovieRigidTransform,
          readGrip?: (t: number) => IAutoMovieRigidTransform,
        ): IAutoMovieRigidTransform => {
          const time: number = start + ratio * (end - start);
          const t: number = Math.min(time, finish);
          const rollStart: number = remove ? gripTime : holdStart;
          const rollEnd: number = remove ? passTime : gripTime;
          const turned: number = (t - rollStart) / (rollEnd - rollStart);
          if (turned <= 0) return roll(entry.posture, target(t), turned);
          const prepared: IAutoMovieRigidTransform | undefined =
            t === time
              ? grip
              : shell === undefined
                ? undefined
                : readGrip?.(context.offset + t);
          const displayed: IAutoMovieRigidTransform =
            prepared ?? gripOf(read(t));
          // Custody composes this displacement before its stored closure offset.
          const full: IAutoMovieRigidTransform =
            shell === undefined
              ? AutoMovieEngineRigidTransform.prepareRelative(displayed)(
                  target(t),
                )
              : carry!(
                  AutoMovieEngineRigidTransform.prepareRelative(displayed)(
                    shell(t),
                  ),
                );
          const u: number = share(turned);
          return {
            position: AutoMovieEngineVector3.scale(full.position, u),
            rotation: AutoMovieEngineQuaternion.prepareSlerp(
              { x: 0, y: 0, z: 0, w: 1 },
              full.rotation,
            )(u),
          };
        },
      };
    }
    // Each transport is admitted with the displayed supports and its own
    // swept path. The held grip keeps its branch through the slide and passage.
    const lay = (
      contact: IAutoMovieMotionHumanContactWindow,
    ): IAutoMovieMotionHumanActionPlan => {
      const plan: IAutoMovieMotionHumanActionPlan = {
        ...base,
        events: [
          ...base.events,
          { name: "footwearReady", time: gripTime },
          { name: "footwearOpening", time: passTime },
          {
            name: remove ? "footwearClear" : "footwearWorn",
            time: finish,
          },
          { name: "relax", time: base.end },
        ],
        contacts: [...base.contacts, contact],
        hands: [hand],
        ...(remove
          ? {
              holds: [{
                prop: params.prop,
                side: hand,
                start: gripTime / base.end,
                site: removal!.site,
                grip: removal!.grip,
                axialRoll: false,
              }],
            }
          : { wears: [{ prop: params.prop, bone: foot, start: finish / base.end }] }),
        posture,
        preparePosture,
      };
      const props = {
        context,
        side: hand,
        certificateOnly: !fixedAttachment && holdSeed === undefined,
        base: { ...base, posture: support },
        rest,
        plan,
      } as const;
      if (holdSeed !== undefined) {
        // Continue the approach's displayed arm onto the fitted pull. Donning
        // releases the shoe before the hand retreats, as MoveIt Task Constructor
        // detaches the placed object before moving the hand away (8762faeab116,
        // demo/src/pick_place_task.cpp, BSD-3-Clause).
        const retreats: boolean = !remove && finish < base.end - 1e-9;
        return trajectoryArmGoal({
          ...props,
          hold: holdSeed,
          span: {
            start: 0,
            ready: firstLocked,
            relax: firstLocked,
            end: firstLocked,
            knots: knots.filter((time) => time < firstLocked),
          },
          transports: [
            {
              start: firstLocked,
              ready: firstLocked,
              relax: finish,
              end: retreats ? finish : base.end,
              knots: knots.filter(
                (time) => firstLocked < time && (!retreats || time < finish),
              ),
              hold: holdSeed,
            },
            ...(retreats
              ? [{
                  start: finish,
                  ready: finish,
                  relax: finish,
                  end: base.end,
                  knots: knots.filter((time) => finish < time),
                }]
              : []),
          ],
        });
      }
      if (passage.raised)
        return trajectoryArmGoal({
          ...props,
          span: { start: 0, ready: firstLocked, relax: finish, end: base.end, knots },
        });
      return trajectoryArmGoal({
        ...props,
        ...(approachLift === undefined
          ? {
              span: {
                start: 0,
                ready: gripTime,
                relax: finish,
                end: base.end,
                knots,
              },
            }
          : {
              span: {
                start: 0,
                ready: holdStart,
                relax: holdStart,
                end: holdStart,
              },
              transports: [
                {
                  start: holdStart,
                  ready: beginHeld,
                  relax: endHeld,
                  end: lowerTime,
                  knots,
                },
                {
                  start: lowerTime,
                  ready: base.end,
                  relax: base.end,
                  end: base.end,
                },
              ],
            }),
      });
    };
    function prepareShown(
      source: IAutoMovieMotionHumanActionPlan,
      contact: IAutoMovieMotionHumanContactWindow,
    ): IAutoMovieMotionHumanActionPlan {
      if (contact.inHand === undefined) return source;
      // The shell follows the admitted wrist, whose turn can differ from the
      // grip fitted before the trajectory was laid.
      const closureOffset: IAutoMovieRigidTransform =
        wornOffset === undefined
          ? offset
          : (() => {
              const closure: IAutoMovieMotionHumanPosture =
                source.posture(gripTime);
              return AutoMovieEngineRigidTransform.prepareRelative(
                gripOf(closure),
              )(
                AutoMovieEngineRigidTransform.prepareCompose(footBone(closure))(
                  wornOffset,
                ),
              );
            })();
      const placed: IAutoMovieMotionHumanContactWindow = prepareContact(
        source.posture,
        closureOffset,
      );
      const { prepare, ...prepared } = source;
      return {
        ...prepared,
        contacts: source.contacts.map((window) =>
          window.inHand === contact.inHand
            ? { ...window, inHand: placed.inHand! }
            : window,
        ),
        ...(prepare === undefined
          ? {}
          : { prepare: () => prepareShown(prepare.call(source), contact) }),
      };
    }
    function gripFrame(bones: IAutoMovieResolvedBones): IAutoMovieRigidTransform {
      return {
        position: gripPoint(bones),
        rotation: bones[AutoMovieEngineBoneIndex[handBone]]!.worldRotation,
      };
    }
    function attached(
      bones: IAutoMovieResolvedBones,
      local: IAutoMovieRigidTransform,
    ): IAutoMovieRigidTransform {
      return AutoMovieEngineRigidTransform.prepareCompose(gripFrame(bones))(local);
    }
    function checkShown(source: IAutoMovieMotionHumanActionPlan): void {
      const index: number = AutoMovieEngineBoneIndex[foot];
      const transfer: number = remove ? gripTime : finish;
      const events: number[] = [...new Set([0, ...keys, lowerTime, base.end])]
        .sort((a, b) => a - b);
      const samples: Set<number> = new Set(events);
      // Read signed material at the arm audit frames and all transfer seams.
      // The arm trajectory separately checks its swept clearance.
      for (let i: number = 1; i < events.length; ++i)
        for (const time of readHumanArmFrameGrid(events[i - 1]!, events[i]!))
          samples.add(time);
      const bonesAt = (time: number): IAutoMovieResolvedBones => {
        const pose: IAutoMoviePose = resolve(source.posture(time)).pose;
        return readBones(remove && time >= transfer ? gripping(pose) : pose);
      };
      const footFrame = (bones: IAutoMovieResolvedBones): IAutoMovieRigidTransform =>
        AutoMovieEngineRigidTransform.bone(bones[index]!);
      const handover: IAutoMovieResolvedBones = bonesAt(transfer);
      const shoeAtTransfer: IAutoMovieRigidTransform = wornOffset === undefined
        ? attached(handover, offset)
        : AutoMovieEngineRigidTransform.prepareCompose(footFrame(handover))(wornOffset);
      const received: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(
        remove ? gripFrame(handover) : footFrame(handover),
      )(shoeAtTransfer);
      for (const time of [...samples].sort((a, b) => a - b)) {
        const bones: IAutoMovieResolvedBones = time === transfer ? handover : bonesAt(time);
        const carries: boolean = remove ? time >= transfer : time < transfer;
        const shoe: IAutoMovieRigidTransform = carries
          ? attached(bones, remove ? received : offset)
          : AutoMovieEngineRigidTransform.prepareCompose(footFrame(bones))(
              remove ? wornOffset! : received,
            );
        const obstruction: IWardrobeFootMaterialWitness | undefined = checkMaterial(bones, shoe);
        if (obstruction !== undefined) throw materialRefusal(obstruction, time);
      }
    }
    return {
      clock: suggested,
      depth: maximumDepth,
      keys: posedKeys,
      ...(heelYaw === undefined ? {} : { heelYaw }),
      certify: (): (() => IAutoMovieMotionHumanActionPlan) => {
        const contact = prepareContact(posture, offset);
        const shown = lay(contact);
        samples = undefined;
        supports = undefined;
        const prepared = prepareShown(shown.prepare?.() ?? shown, contact);
        checkShown(prepared);
        return () => prepared;
      },
    };
  }
}

/** Report the actual material obstruction of a candidate shoe path. */
function materialRefusal(
  witness: IWardrobeFootMaterialWitness,
  time: number,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "material",
    value: 1_000 * witness.excess,
    feasible: null,
    reason: `the footwear path puts ${witness.parts} ${(-1_000 * witness.gap).toFixed(1)} mm into contact at ${time.toFixed(3)} s`,
    fix: "present the held shoe where its material and the working foot clear each other",
  });
}

/** Bind the paths to and from the waypoint above the supporting thigh. */
function prepareVia(
  from: IAutoMovieRigidTransform,
  via: IAutoMovieRigidTransform,
  to: IAutoMovieRigidTransform,
  fromTime: number,
  viaTime: number,
  toTime: number,
): (t: number) => IAutoMovieRigidTransform {
  const before = prepareWardrobeHandPath(from, via);
  const after = prepareWardrobeHandPath(via, to);
  const rise: number = 1 / (viaTime - fromTime);
  const fall: number = 1 / (toTime - viaTime);
  return (t): IAutoMovieRigidTransform => {
    if (t === viaTime) return via;
    return t < viaTime
      ? before((t - fromTime) * rise)
      : after((t - viaTime) * fall);
  };
}

function pullTurn(
  from: IAutoMovieRigidTransform["rotation"],
  to: IAutoMovieRigidTransform["rotation"],
  axis: IAutoMovieVector3,
): number {
  const local = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(from),
    to,
  );
  return (360 / Math.PI) * Math.atan2(AutoMovieEngineVector3.dot(local, axis), local.w);
}

/** Read a prepared wrist roll about the same bar point throughout the hold. */
function prepareTurnWrist(
  contact: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  keys: readonly IWardrobeFootTurn[],
): (
  wrist: IAutoMovieMotionHumanHand.IWrist,
  time: number,
) => IAutoMovieMotionHumanHand.IWrist {
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const turn = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
  const after = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    keys.length,
    (i) => keys[i]!.time,
  );
  const intervals = keys.slice(1).map((to, index) => {
    const from = keys[index]!;
    const difference: number = to.turn - from.turn;
    const short: number = difference - 360 * Math.round(difference / 360);
    const rate: number = 1 / (to.time - from.time);
    return (time: number) => from.turn + short * share((time - from.time) * rate);
  });
  return (wrist, time) => {
    if (time <= keys[0]!.time || keys[keys.length - 1]!.time <= time) return wrist;
    const rotation = AutoMovieEngineQuaternion.multiply(
      wrist.rotation,
      turn(intervals[after(time) - 1]!(time)),
    );
    return {
      point: AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          wrist.point,
          AutoMovieEngineQuaternion.rotateVector(wrist.rotation, contact),
        ),
        AutoMovieEngineQuaternion.rotateVector(rotation, contact),
      ),
      rotation,
    };
  };
}

interface IWardrobeFootTurn {
  time: number;
  turn: number;
}

/** The grip and swivel anchor observed on the same displayed entry pose. */
interface IRestingArm {
  grip: IAutoMovieRigidTransform;
  elbow: IAutoMovieVector3;
}

interface IWardrobeFootFreeKey extends IWardrobeFootKeyPose {
  aimed: IAutoMovieMotionHumanPosture;
  bend: IAutoMovieVector3;
  bones: IAutoMovieResolvedBones;
  room: number;
}

/** Place the support and foot path before fitting the hand and its custody. */
function placeFootwearBase(
  base: IAutoMovieMotionHumanActionPlan,
  end: number,
  write: (time: number) => number,
  read: (time: number) => number,
): IAutoMovieMotionHumanActionPlan {
  const still =
    base.legsStill === undefined
      ? undefined
      : {
          start: write(base.legsStill.start),
          end: write(base.legsStill.end),
          posture: base.posture(base.legsStill.start),
        };
  return {
    ...base,
    end,
    events: base.events.map((key) => ({ ...key, time: write(key.time) })),
    ...(still === undefined
      ? {}
      : { legsStill: { start: still.start, end: still.end } }),
    // The seat and opposite sole keep the same full-action support windows.
    posture: (time, projection, evaluation) =>
      still !== undefined && still.start <= time && time < still.end
        ? still.posture
        : base.posture(read(time), projection, evaluation),
  };
}

/**
 * Whether one refusal's miss is nearer than another's: a measured miss under
 * an unmeasured one, a smaller under a larger.
 */
function nearer(
  a: AutoMovieMotionHumanRefusal,
  b: AutoMovieMotionHumanRefusal,
): boolean {
  if (typeof a.value !== "number") return false;
  return typeof b.value !== "number" || a.value < b.value;
}

/**
 * Positive axial clearance at either end of a visible hand-foot exchange.
 */
const AIR: number = 0.025;

/**
 * Find an actual phase boundary in seconds.
 */
function event(plan: IAutoMovieMotionHumanActionPlan, name: string): number {
  return (
    plan.events.find(
      (key: IAutoMovieMotionEvent): boolean => key.name === name,
    )!.time
  );
}

/**
 * At removal, take the heel counter's side as a pick up takes a handle
 * (`humanGraspHand`): the hand from the grip's outer side, wrapped about its
 * line, so taking off and putting on hold the footwear alike.
 */
function prepareGripFrame(
  context: IAutoMovieMotionHumanActionContext<IWardrobePropParams>,
  prop: IAutoMovieMotionHumanPropReader["prop"],
  hand: AutoMovieHumanSide,
  site: IAutoMovieVector3,
): (shoe: IAutoMovieRigidTransform) => {
  frame: IAutoMovieRigidTransform;
  site: string;
  grip: AutoMovieGripKind;
} {
  const { body, entry }: typeof context = context;
  // Choose the heel counter side that faces the working shoulder.
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    preparePickUpPostureShoulder(context, hand)(entry.posture),
    preparePickUpPostureShoulder(
      context,
      hand === "left" ? "right" : "left",
    )(entry.posture),
  );
  const grasp: ReturnType<typeof prepareHumanGraspHand> = prepareHumanGraspHand(
    body,
    hand,
  );
  const targets: Map<string, ReturnType<typeof HumanGraspTarget>> = new Map();
  return (shoe) => {
    const left: number = AutoMovieEngineVector3.dot(
      AutoMovieEngineQuaternion.rotateVector(shoe.rotation, {
        x: 1,
        y: 0,
        z: 0,
      }),
      toward,
    );
    const id: string = left >= 0 ? "heelLeft" : "heelRight";
    let target: ReturnType<typeof HumanGraspTarget> | undefined = targets.get(
      id,
    );
    if (target === undefined) {
      const hold: IAutoMovieAffordance = readWardrobeAffordance(prop, id, "handle");
      target = HumanGraspTarget(prop, hold.id);
      targets.set(id, target);
    }
    const held = target.at(shoe);
    const wrist: IAutoMovieMotionHumanHand.IWrist = grasp(held);
    return {
      frame: {
        position: AutoMovieEngineVector3.add(
          wrist.point,
          AutoMovieEngineQuaternion.rotateVector(wrist.rotation, site),
        ),
        rotation: wrist.rotation,
      },
      site: id,
      grip: held.grip,
    };
  };
}
