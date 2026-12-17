import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreRomTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieGripKind,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareHumanBendSearchStrainOf } from "../bend-search/prepareHumanBendSearchStrainOf";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../body-kinematics/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IHumanPoseBones } from "../body-kinematics/IHumanPoseBones";
import type { GraspTrial } from "../body-kinematics/prepare-human-grasp-search/GraspTrial";
import { prepareDirectPostureBones } from "../body-kinematics/prepareDirectPostureBones";
import { prepareHumanGraspSearch } from "../body-kinematics/prepareHumanGraspSearch";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { humanContactFreedom } from "../contact-freedom/humanContactFreedom";
import { prepareHumanGraspTargetModel } from "../grasp-target/prepareHumanGraspTargetModel";
import { prepareOffset as prepareHandOffset } from "../hand-placement/human-hand/prepareOffset";
import { readHumanPropBinding } from "../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareGripFits } from "../motion-compiler/contact/prepareGripFits";
import { STRIKING_ROLL_LIMITS } from "../striking-held/STRIKING_ROLL_LIMITS";
import { GRASP_USE_TILTS } from "./GRASP_USE_TILTS";
import { GRASP_USE_TURNS } from "./GRASP_USE_TURNS";
import type { IHumanGraspFrame } from "./IHumanGraspFrame";
import type { IHumanGraspPlacement } from "./IHumanGraspPlacement";
import type { IHumanGripCandidatesFamily } from "./IHumanGripCandidatesFamily";
import type { IHumanGripChoiceChosen } from "./IHumanGripChoiceChosen";
import type { IHumanGripChoiceProps } from "./IHumanGripChoiceProps";
import type { IHumanGripPriority } from "./IHumanGripPriority";
import { graspPlacement } from "./graspPlacement";
import { prepareAxialGripTurns } from "./prepareAxialGripTurns";
import { prepareFixedGraspPlacements } from "./prepareFixedGraspPlacements";
import { prepareGraspDemandGrip } from "./prepareGraspDemandGrip";
import { prepareGraspDemandKey } from "./prepareGraspDemandKey";
import { prepareGraspStroke } from "./prepareGraspStroke";
import { prepareGraspUse } from "./prepareGraspUse";
import { prepareGraspUseGeometry } from "./prepareGraspUseGeometry";
import { prepareGripClosures } from "./prepareGripClosures";
import { prepareHumanGraspHandTurns } from "./prepareHumanGraspHandTurns";
import { prepareHumanGraspPlacements } from "./prepareHumanGraspPlacements";
import { prepareHumanGraspReachAround } from "./prepareHumanGraspReachAround";
import { prepareHumanGripCandidatesOf } from "./prepareHumanGripCandidatesOf";
import { prepareHumanGripPalmClear } from "./prepareHumanGripPalmClear";
import { rankCarriedGrip } from "./rankCarriedGrip";
import { selectGripClosingWrist } from "./selectGripClosingWrist";

/**
 * The grasp a grip takes an affordance by: among the grasps its shape admits,
 * the one the arm reaches best from the posture the act enters with
 * (`humanGraspReachable`: the arm's fit error over the grasp and its keys,
 * the grasps ranked by reachability as Miller et al. 2003 rank a part's
 * symmetric grasps), each admitted only where its closure ends clear of the
 * part (Miller and Allen 2004). The keys are the later fixed placements the
 * prop rides to in the hand (`rides`) and any use's presentation.
 *
 * The grasps tried: without a use, the turns about the wrapped axis its
 * symmetry allows and, for a round part in a power grip, the tilts to the
 * palm's diagonal (`AutoMovieMotionHumanGripCandidates`); with a use, every
 * turn and the oblique tilts a use may need (`HumanGraspUse.AROUND`,
 * `OBLIQUE`), each also judged holding the tool presented on its use's line
 * (`HumanGraspUse.prepare`); a straight bar (a declared `length`) from its
 * declared end, and end for end only where none of that end's grasps is
 * admitted or, carried on to later placements, where the carry leaves the
 * hand's turn unmade (Li and Sastry 1988). A grasp the arm holds only
 * nearly is taken by the hand the arm shows for it.
 *
 * @returns The grasp or an `affordance` finding on `use` when no grasp holds it.
 */
export function prepareHumanGripChoice(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanGripChoiceProps,
): IAutoMovieResult<IHumanGripChoiceChosen, IAutoMovieMotionError, null> {
  const { body } = context;
  const { side } = props;
  const closure: number = context.offset + props.time;
  const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(
    context,
    props.prop,
    props.time,
  );
  if (!bound.success) return bound;
  const reader: ReturnType<typeof context.prop> = bound.value;
  const affordances: typeof reader.prop.affordances = reader.prop.affordances;
  const affordance: IAutoMovieAffordance | undefined = affordances?.find(
    (a: IAutoMovieAffordance): boolean => a.id === props.site,
  );
  const admitted: ReturnType<typeof prepareHumanGraspTargetModel> = prepareHumanGraspTargetModel(
    reader.prop,
    affordance ?? props.site,
    closure,
  );
  if (!admitted.success) return admitted;
  const frame: IAutoMovieRigidTransform = reader.frame(closure);
  const target: IAutoMovieMotionHumanGrasp.ITarget = admitted.value.at(frame);
  const grip: AutoMovieGripKind = props.grip ?? target.grip;
  const family: IHumanGripCandidatesFamily = prepareHumanGripCandidatesOf(
    body,
    {
      target,
      side,
      grip,
      symmetry: affordance?.symmetry ?? "none",
      ...(props.others === undefined ? {} : { others: props.others }),
      // A straight bar is taken from its declared end, the other end searched
      // only where none of the first is admitted.
      ...(affordance?.length === undefined
        ? {}
        : { length: affordance.length }),
    },
  );
  const turns: readonly number[] =
    props.use === undefined ? family.turns : GRASP_USE_TURNS;
  const tilts: readonly number[] =
    props.use === undefined ? family.tilts : GRASP_USE_TILTS;
  const around: (turn: number) => IHumanGraspFrame =
    prepareHumanGraspReachAround(target);
  const raw: ReturnType<typeof prepareHumanGraspHandTurns> = prepareHumanGraspHandTurns(
    body,
    side,
    target,
    props.socket,
  );
  // A general course can mutate the wrist it receives. Only immutable
  // material turns may share a closure. A displayed wrist is always tested
  // on its own, even when the requested wrist came from a symmetric family.
  const representative: Map<IAutoMovieMotionHumanHand.IWrist, IAutoMovieMotionHumanHand.IWrist> =
    new Map();
  const fixedCourse: boolean = props.course === undefined ||
    props.stances !== undefined;
  const wristAt: typeof raw =
    turns.length > 1 && fixedCourse && props.others === undefined &&
    props.demands === undefined && props.use === undefined
      ? prepareAxialGripTurns(target, raw, representative)
      : raw;
  // A footwear heel-counter pinch whose palm enters the wall it pinches is
  // taken with its palm moved onto the wall's surface
  // (`prepareHumanGripPalmClear`) and its wrist fixed: the footwear reach lays
  // that grasp from its prepared opening posture, whereas ranking an unbraced
  // entry would pick an approach unrelated to the pinch. Other precision grips
  // remain in the reachability search below so an unreachable declared wrist is
  // not forced fixed on a standing base.
  if (
    !props.socket &&
    props.use === undefined &&
    grip === "precision" &&
    target.grip === "precision" &&
    (affordance?.symmetry ?? "none") === "none" &&
    (props.site === "heelLeft" || props.site === "heelRight") &&
    affordances?.some(({ id, kind }) => id === "wear" && kind === "socket")
  ) {
    const declaredWrist: IAutoMovieMotionHumanHand.IWrist = wristAt(0)(0);
    const peek: ReturnType<ReturnType<typeof prepareHumanGripPalmClear>> = prepareHumanGripPalmClear(body, side, target)(
      declaredWrist,
      closure,
    );
    if (!peek.success) return peek;
    const clearWrist: IAutoMovieMotionHumanHand.IWrist = peek.value;
    if (clearWrist !== declaredWrist)
      return { ...admitted, value: { ...chosen(clearWrist, target), fixedWrist: true } };
  }
  const posture: IAutoMovieMotionHumanPosture = props.posture ??
    context.entry.posture;
  const bend: IAutoMovieVector3 =
    props.openingBend ??
      AutoMovieMotionHumanBend.prepareHang(body, side)(posture);
  const use: typeof props.use = props.use;
  const request: Parameters<typeof prepareGraspUse>[0] | undefined = use === undefined
    ? undefined
    : { context, prop: props.prop, handle: props.site, side, use };
  const geometry: ReturnType<typeof prepareGraspUseGeometry> | undefined = request === undefined
    ? undefined
    : prepareGraspUseGeometry(request, frame);
  if (geometry?.success === false) return admitted.warnings === undefined ? geometry
    : { ...geometry, warnings: [...admitted.warnings, ...(geometry.warnings ?? [])] };
  const material: NonNullable<NonNullable<typeof geometry>["value"]> | undefined = geometry?.value;
  const prepareUse: (() => ReturnType<typeof prepareGraspUse>) | undefined =
    request === undefined || material === undefined
      ? undefined
      : () => prepareGraspUse(request, material);
  const demands = props.demands;
  const gripOf = demands === undefined
    ? undefined
    : prepareGraspDemandGrip(
        context,
        props.prop,
        side,
        context.entry.posture,
        frame,
      );
  const demanded = demands === undefined
    ? undefined
    : prepareGraspDemandKey(body, side);
  const measure: ReturnType<typeof prepareGraspStroke> =
    demands !== undefined && props.course === undefined
      ? prepareGraspStroke(context, side)
      : (key: IAutoMovieMotionHumanGrasp.IKey) => key;
  const required: IAutoMovieMotionHumanGrasp.IReachableRequired | undefined =
    prepareUse === undefined && demands === undefined
      ? undefined
      : {
          bound: 1,
          measure: (
            keys: readonly IAutoMovieMotionHumanGrasp.IKeyReading[],
          ): number =>
            keys.reduce(
              (
                worst: number,
                { judged, bound }: IAutoMovieMotionHumanGrasp.IKeyReading,
              ): number =>
                Number.isNaN(judged)
                  ? worst
                  : Math.max(
                      worst,
                      judged /
                        (bound === Infinity ? STRIKING_ROLL_LIMITS.MISS : bound),
                    ),
              0,
            ),
        };
  const fixedPlacements: ReturnType<typeof prepareFixedGraspPlacements> =
    demands !== undefined && props.course === undefined &&
    props.stances === undefined && props.use === undefined
      ? prepareFixedGraspPlacements(context, side, posture, bend)
      : {};
  // Only material turns and fixed rides own every input to their arm goals.
  // Keep courses, authored bends and later actions on their own readers.
  const reuse: ReturnType<typeof prepareGripFits> =
    use === undefined && demands === undefined && props.course === undefined && props.stances === undefined &&
    props.openingBend === undefined && context.carrier === undefined && context.stops === undefined
      ? prepareGripFits(body, context.handover, "affordanceGrips")
      : undefined;
  const search: ReturnType<ReturnType<typeof prepareHumanGraspSearch>> =
    prepareHumanGraspSearch(body, side, true, props.stances, reuse)(
      posture,
      bend,
      required === undefined,
    );
  const rides: readonly IAutoMovieRigidTransform[] = props.rides ?? [];
  // Each later placement the prop rides to, as the frame its wrist is placed in.
  const riders: readonly ((
    local: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform)[] = rides.map(
    AutoMovieCoreRigidTransform.prepareCompose,
  );
  const stroke:
    | ((
        wrist: IAutoMovieMotionHumanHand.IWrist,
        shown: IAutoMovieMotionHumanHand.IWrist,
        trial?: GraspTrial,
      ) => Generator<IAutoMovieMotionHumanGrasp.IKey>)
    | undefined =
    rides.length === 0 && props.course === undefined && demands === undefined
      ? undefined
      : function* (
          wrist: IAutoMovieMotionHumanHand.IWrist,
          shown: IAutoMovieMotionHumanHand.IWrist,
          trial?: GraspTrial,
        ): Generator<IAutoMovieMotionHumanGrasp.IKey> {
          // The prop rides the asked wrist rigidly to each later placement,
          // as an attached body rides its link (MoveIt `AttachedBody`): the
          // same grasp must hold the hand there too.
          for (const ride of riders) {
            const carried: IAutoMovieRigidTransform = ride({
              position: wrist.point,
              rotation: wrist.rotation,
            });
            yield measure({
              posture,
              wrist: { point: carried.position, rotation: carried.rotation },
              bend,
            });
          }
          if (props.course !== undefined) yield* props.course(wrist, shown);
          if (
            demands !== undefined && gripOf !== undefined && demanded !== undefined
          )
            for (const pose of demands(gripOf(shown, trial)))
              yield measure(demanded(pose), pose);
        };
  // Deduplicate digit closure by wrist coordinates within this preparation
  // call so candidate screening and search never close the same wrist twice.
  const socket: IAutoMovieVector3 | undefined = props.socket
    ? prepareHandOffset(body, side, "grip")().point
    : undefined;
  // Clearing a phalanx can push the wrist off the handle. Test the socket
  // after that shift, including when closing on a displayed wrist.
  function socketMiss(wrist: IAutoMovieMotionHumanHand.IWrist): number {
    return socket === undefined
      ? 0
      : AutoMovieCoreVector3.distance(
          target.point,
          AutoMovieCoreVector3.add(
            wrist.point,
            AutoMovieCoreQuaternion.rotateVector(wrist.rotation, socket),
          ),
        );
  }
  const screen: ReturnType<typeof prepareGripClosures> = prepareGripClosures(
    family.admitted,
  );
  function closes(wrist: IAutoMovieMotionHumanHand.IWrist): boolean {
    return socketMiss(wrist) <= AutoMovieCoreFilmTolerance.SITE &&
      screen.accepts(representative.get(wrist) ?? wrist);
  }
  function rankPlacements(
    placements: readonly IHumanGraspPlacement[],
    nearest: boolean,
    carryTier?: (placement: IHumanGraspPlacement) => 0 | 1 | 2,
  ): IAutoMovieMotionHumanGrasp.IReach {
    if (prepareUse !== undefined)
      return search(placements, [], undefined, [], required, closes, {
        ...(stroke === undefined ? {} : { before: stroke }),
        ...(props.course === undefined ? { handJudge: true } : {}),
        ...(demands === undefined ? {} : { worstKey: true }),
        use: { read: undefined, prepare: prepareUse },
      });
    return search(
      placements,
      [],
      stroke,
      [],
      required,
      closes,
      required !== undefined
        ? {
            ...fixedPlacements,
            worstKey: true,
            ...(props.course === undefined ? { handJudge: true } : {}),
          }
        : nearest
          ? {
              carryTolerance: tolerance,
              ...(priority?.openingMiss === undefined ? {} : { openingMiss: priority.openingMiss }),
              ...(carryTier === undefined ? {} : { carryTier }),
            }
          : undefined,
    );
  }
  // Without a use, the grasp as declared is taken where the arm holds it, and
  // every later placement it rides to, to the planner's own tolerances (a
  // millimetre, and the angle a joint is resolved to), and the family is
  // searched only where it does not: the declared grip first, as a pick-up
  // takes it, every turn and tilt fitted only for a grip the wrist cannot
  // hold as declared.
  const tolerance: number =
    HUMAN_ARM_TRAJECTORY_TOLERANCE + AutoMovieCoreRomTolerance;
  // Required tool poses bypass the reach tiers entirely. In that case
  // even the shoulder's posture solve has no consumer.
  const priority: IHumanGripPriority | undefined =
    required === undefined ? preparePriority() : undefined;
  function preparePriority(): IHumanGripPriority {
    const leftSide: boolean = side === "left";
    const upperBone: AutoMovieHumanoidBone = leftSide
      ? "leftUpperArm"
      : "rightUpperArm";
    const lowerBone: AutoMovieHumanoidBone = leftSide
      ? "leftLowerArm"
      : "rightLowerArm";
    const handBone: AutoMovieHumanoidBone = leftSide ? "leftHand" : "rightHand";
    const upperIdx: number = AutoMovieCoreBoneIndex[upperBone];
    const lowerIdx: number = AutoMovieCoreBoneIndex[lowerBone];
    const handIdx: number = AutoMovieCoreBoneIndex[handBone];
    const upperLen: number = AutoMovieCoreVector3.distance(
      body.rest[upperIdx]!,
      body.rest[lowerIdx]!,
    );
    const lowerLen: number = AutoMovieCoreVector3.distance(
      body.rest[lowerIdx]!,
      body.rest[handIdx]!,
    );
    const minReach: number = Math.abs(upperLen - lowerLen);
    const maxReach: number = upperLen + lowerLen;
    // Arm rotation changes the upper arm's orientation, never its origin.
    // Only the placed root and the shoulder's ancestors locate that origin.
    const shoulder: IAutoMovieVector3 = prepareDirectPostureBones(body, [upperBone])(
      posture,
    )[upperIdx]!.worldPosition;
    const targetAxis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      target.axis,
    );
    const toShoulder: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      shoulder,
      target.point,
    );
    const perpShoulder: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      toShoulder,
      targetAxis,
      -AutoMovieCoreVector3.dot(toShoulder, targetAxis),
    );
    const perpApproach: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
      target.approach,
      targetAxis,
      -AutoMovieCoreVector3.dot(target.approach, targetAxis),
    );
    const approachLen: number = AutoMovieCoreVector3.length(perpApproach);
    const shoulderLen: number = AutoMovieCoreVector3.length(perpShoulder);
    let thetaStar: number | undefined;
    if (approachLen > 1e-6 && shoulderLen > 1e-6) {
      const a0: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
        perpApproach,
        1 / approachLen,
      );
      const a1: IAutoMovieVector3 = AutoMovieCoreVector3.cross(targetAxis, a0);
      thetaStar =
        (Math.atan2(
          -AutoMovieCoreVector3.dot(perpShoulder, a1),
          -AutoMovieCoreVector3.dot(perpShoulder, a0),
        ) *
          180) /
        Math.PI;
    }
    function pointMissMm(
      point: IAutoMovieVector3,
      root: IAutoMovieVector3 = shoulder,
    ): number {
      const d: number = AutoMovieCoreVector3.distance(root, point);
      if (d > maxReach) return 1000 * (d - maxReach);
      if (d < minReach) return 1000 * (minReach - d);
      return 0;
    }
    // A rigid two-link arm cannot leave its shoulder annulus. Only the
    // opening shoulder bounds the grasp score. Other shoulders and rides
    // rank the search and must never prune an opening wrist.
    const misses: WeakMap<IAutoMovieMotionHumanHand.IWrist, number> | undefined =
      props.course === undefined && props.stances === undefined &&
      body.chains[leftSide ? "leftArm" : "rightArm"] !== undefined
        ? new WeakMap() : undefined;
    function opening(wrist: IAutoMovieMotionHumanHand.IWrist): number {
      const known: number | undefined = misses?.get(wrist);
      if (known !== undefined) return known;
      const value: number = pointMissMm(wrist.point);
      misses?.set(wrist, value);
      return value;
    }
    function reaches(wrist: IAutoMovieMotionHumanHand.IWrist): boolean {
      if (opening(wrist) > tolerance) return false;
      if (props.shoulders !== undefined)
        for (const root of props.shoulders)
          if (pointMissMm(wrist.point, root) > tolerance) return false;
      for (const ride of riders) {
        const carried: IAutoMovieRigidTransform = ride({
          position: wrist.point,
          rotation: wrist.rotation,
        });
        if (pointMissMm(carried.position) > tolerance) return false;
      }
      return true;
    }
    return {
      reaches, thetaStar,
      // Leave a full site tolerance for FK roundoff at the boundary.
      ...(misses === undefined ? {} : {
        openingMiss: (wrist: IAutoMovieMotionHumanHand.IWrist): number =>
          Math.max(0, opening(wrist) - 1000 * AutoMovieCoreFilmTolerance.SITE),
      }),
    };
  }
  const initial: IHumanGraspPlacement | undefined =
    prepareUse === undefined && stroke === undefined
      ? graspPlacement(0, 0, wristAt(0)(0))
      : undefined;
  const declared: IAutoMovieMotionHumanGrasp.IReach | undefined =
    initial !== undefined &&
    priority?.reaches(initial.wrist) &&
    closes(initial.wrist)
      ? rankPlacements([initial], false)
      : undefined;
  const held: boolean =
    declared !== undefined && declared.miss <= tolerance;
  const reached: IAutoMovieMotionHumanGrasp.IReach =
    required === undefined && rides.length > 0 && family.other.length > 0
      ? carried()
      : own().reach;
  // The grasp chosen without a carry.
  function own(): IFound {
    return held ? { reach: declared!, other: false } : widened();
  }
  // A straight bar carried on to later placements is judged by the task it
  // must serve, not by its approach alone (Li and Sastry 1988, "Task-oriented
  // optimal grasping by multifingered robot hands", IEEE J. Robot. Autom.
  // 4(1):32): the grasp chosen as without a carry is kept unless its carry
  // leaves the hand's turn unmade at a placement, the forearm and the wrist
  // unable to turn the hand there inside their ranges' reserve (the strain an
  // elbow is placed by, `AutoMovieMotionHumanBend.strainOf`, at least
  // `HUMAN_BEND_STRAIN_UNMADE`). Only then is the other end searched, as
  // GraspIt widens its search only when the ranked grasps fail, and taken
  // where its grasp holds and its carry strains the arm less.
  function carried(): IAutoMovieMotionHumanGrasp.IReach {
    const { reach, other }: IFound = own();
    if (other) return reach;
    return rankCarriedGrip(
      reach,
      tolerance,
      props.course !== undefined,
      closes,
      prepareStrained,
      (): readonly IHumanGraspPlacement[] =>
        prepareHumanGraspPlacements(turns, family.other, wristAt),
      priority!.reaches,
      (
        choices: readonly IHumanGraspPlacement[],
      ): IAutoMovieMotionHumanGrasp.IReach =>
        rankPlacements(choices, false),
    );
  }
  // The arm's strain over a grasp's carry: at each placement the prop rides
  // to, the arm fitted to the wrist it carries there, its elbow left to the
  // body, and the strain of its upper and lower arm.
  function prepareStrained(): (
    reach: IAutoMovieMotionHumanGrasp.IReach,
  ) => number {
    const left: boolean = side === "left";
    const requested: readonly AutoMovieHumanoidBone[] = left
      ? ["leftUpperArm", "leftLowerArm"]
      : ["rightUpperArm", "rightLowerArm"];
    const readArm: IHumanPoseBones = preparePoseBones(body, requested);
    const resolve: ReturnType<typeof prepareResolveHumanPosture> =
      prepareResolveHumanPosture(body, requested);
    const strainOf: ReturnType<typeof prepareHumanBendSearchStrainOf> =
      prepareHumanBendSearchStrainOf(body, side);
    const upper: number = left
      ? AutoMovieCoreBoneIndex.leftUpperArm
      : AutoMovieCoreBoneIndex.rightUpperArm;
    const lower: number = left
      ? AutoMovieCoreBoneIndex.leftLowerArm
      : AutoMovieCoreBoneIndex.rightLowerArm;
    return (reach: IAutoMovieMotionHumanGrasp.IReach): number => {
      let sum: number = 0;
      for (const ride of riders) {
        const placed: IAutoMovieRigidTransform = ride({
          position: reach.wrist.point,
          rotation: reach.wrist.rotation,
        });
        const strain:
          | ((
              upper: IAutoMovieQuaternion,
              lower: IAutoMovieQuaternion,
              lowerWorld: IAutoMovieQuaternion,
            ) => number)
          | null = strainOf === null ? null : strainOf(placed.rotation);
        if (strain === null) return 0;
        const goal: IAutoMovieMotionHumanPosture["limbs"]["leftArm"] = {
          point: placed.position,
          rotation: placed.rotation,
          bend,
          elbow: "strain",
        };
        const bones: IAutoMovieResolvedBones = readArm(
          resolve({
            ...posture,
            limbs: left
              ? { ...posture.limbs, leftArm: goal }
              : { ...posture.limbs, rightArm: goal },
          }).pose,
        );
        const below: IAutoMovieResolvedBone = bones[lower]!;
        sum += strain(
          bones[upper]!.localRotation,
          below.localRotation,
          below.worldRotation,
        );
      }
      return sum;
    };
  }
  // The family ranked by cost: a straight bar's declared end, and its other
  // end only where the first ranking's grasp is not admissible (its closure
  // ends inside the object, or the arm does not hold it to the tolerances the
  // declared grasp is held to), as GraspIt's planner widens its search only
  // when the ranked grasps fail (`src/EGPlanner/onLineGraspInterface.cpp`,
  // 83a6d4c). Then the grasp the arm holds is taken, else one whose closure
  // ends clear, else the one the arm misses least.
  // Prioritize the two-bone reach annulus across the grasp and its rides
  // before digit closure or IK (GraspIt, Miller et al. 2003). Within that
  // set, try the shoulder-facing hemisphere first. An outlying wrist can
  // still win the unrestricted fallback.
  function searchOrdered(
    triedTilts: readonly number[],
  ): IAutoMovieMotionHumanGrasp.IReach {
    const all: readonly IHumanGraspPlacement[] = prepareHumanGraspPlacements(
      turns,
      triedTilts,
      wristAt,
      initial === undefined ? [] : [initial],
      fixedCourse && demands === undefined,
    );
    if (priority === undefined || all.length <= 1)
      return rankPlacements(all, true);
    const { reaches, thetaStar }: IHumanGripPriority = priority;
    function tier(placement: IHumanGraspPlacement): 0 | 1 | 2 {
      if (!reaches(placement.wrist)) return 2;
      // With no preferred hemisphere every reachable wrist is first.
      return thetaStar === undefined ||
        Math.abs(((((placement.turn - thetaStar) % 360) + 540) % 360) - 180) <= 90
        ? 0 : 1;
    }
    if (fixedCourse) return rankPlacements(all, true, tier);
    // A course callback can change live inputs. Finish the reach screen
    // in authored order before running any such callback.
    const prior: Map<IHumanGraspPlacement, 0 | 1 | 2> = new Map();
    for (const placement of all) prior.set(placement, tier(placement));
    return rankPlacements(
      all,
      true,
      (placement: IHumanGraspPlacement): 0 | 1 | 2 => prior.get(placement)!,
    );
  }
  function widened(): IFound {
    const first: IAutoMovieMotionHumanGrasp.IReach = searchOrdered(tilts);
    if (props.use !== undefined || family.other.length === 0)
      return { reach: first, other: false };
    const firstClosed: boolean = closes(first.wrist);
    const firstMeasure: number = required?.measure(first.keys) ?? 0;
    if (firstClosed && first.miss <= tolerance &&
      (required === undefined || firstMeasure <= required.bound))
      return { reach: first, other: false };
    const second: IAutoMovieMotionHumanGrasp.IReach = searchOrdered(
      family.other,
    );
    const secondClosed: boolean = closes(second.wrist);
    if (required !== undefined && firstClosed === secondClosed) {
      const secondMeasure: number = required.measure(second.keys);
      if (firstMeasure > required.bound || secondMeasure > required.bound)
        return secondMeasure < firstMeasure
          ? { reach: second, other: true }
          : { reach: first, other: false };
    }
    return (secondClosed && second.miss <= tolerance) ||
      (secondClosed && !firstClosed) ||
      (secondClosed === firstClosed && second.miss < first.miss)
      ? { reach: second, other: true }
      : { reach: first, other: false };
  }
  if (
    required !== undefined &&
    props.use !== undefined &&
    required.measure(reached.keys) > required.bound
  )
    return { ...refuseHumanMotion({
      kind: "affordance",
      axis: "use",
      value: props.use.line,
      reason: `no grasp of ${props.prop}'s ${props.site} the arm reaches also holds it presented for its use`,
      fix: "grip another affordance, name another use line, or grip without use",
    }, closure), ...(admitted.warnings === undefined ? {} : { warnings: admitted.warnings }) };

  const wrist: IAutoMovieMotionHumanHand.IWrist = selectGripClosingWrist(
    reached.wrist,
    reached.shown,
    reached.keys[0]!.miss,
    tolerance,
    closes,
  );
  if (socket !== undefined && !closes(wrist))
    return {
      ...refuseHumanMotion({
        kind: "reach",
        axis: "affordance",
        value: socketMiss(wrist),
        feasible: { kind: "range", minimum: 0, maximum: AutoMovieCoreFilmTolerance.SITE, unit: "m" },
        reason: "the hand cannot close clear of the handle with its grip socket on the site",
        fix: "choose another approach or handle",
      }, closure, target.point),
      warnings: [...(admitted.warnings ?? []), ...(geometry?.warnings ?? [])],
    };
  const selected: IHumanGripChoiceChosen = chosen(wrist, around(reached.turn));
  const digits: IAutoMovieMotionHumanGrip.ICloseResult | undefined =
    screen.known(representative.get(wrist) ?? wrist);
  if (digits !== undefined) selected.closure = digits;
  if (props.others !== undefined) {
    if (digits === undefined)
      return refuseHumanMotion({
        kind: "reach",
        axis: "affordance",
        value: props.site,
        reason: "no screened grip closes on the offered handle clear of the giving hand",
        fix: "offer a free grip within reach of the receiver",
      }, closure, target.point);
    // Rolling after this coupled closure would move the palm into another
    // hand. The same wrist must survive the full approach and carry.
    selected.fixedWrist = true;
    selected.freedom = { type: "fixed" };
  }
  return geometry?.warnings === undefined
    ? { ...admitted, value: selected }
    : {
        ...admitted,
        value: selected,
        warnings: [...(admitted.warnings ?? []), ...geometry.warnings],
      };

  function chosen(
    wrist: IAutoMovieMotionHumanHand.IWrist,
    turned: IHumanGraspFrame,
  ): IHumanGripChoiceChosen {
    return {
      wrist,
      approach: turned.approach,
      grip,
      colliders: target.colliders,
      aperture: target.width,
      ...(affordance === undefined
        ? {}
        : {
            freedom: humanContactFreedom({
              body,
              side,
              affordance,
              grip,
              axis: turned.axis,
              hand: wrist.rotation,
            }),
          }),
    };
  }
}

/**
 * A grasp found, and whether it takes a straight bar by its other end.
 */
interface IFound {
  /**
   * The grasp.
   */
  reach: IAutoMovieMotionHumanGrasp.IReach;

  /**
   * Whether it is one of the other end's.
   */
  other: boolean;
}
