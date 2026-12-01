import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanoidBone,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HumanGrasp } from "../../handling/internal/HumanGrasp";
import { HumanGraspSearch } from "../../handling/internal/HumanGraspSearch";
import { HumanGraspUse } from "../../handling/internal/HumanGraspUse";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { humanContactFreedom } from "./AutoMovieMotionHumanContact";
import { humanGripCandidatesOf } from "./AutoMovieMotionHumanGripCandidates";
import type { IHumanGripCandidatesFamily } from "./AutoMovieMotionHumanGripCandidates";
import { motionHumanBendStrain } from "./motionHumanBendStrain";
import { AutoMovieEngineRomTolerance } from "@automovie/engine";
import type { IHumanPoseBones } from "../../posture/internal/IHumanPoseBones";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";

/*
 * The grasp a grip takes an affordance by: among the grasps its shape admits,
 * the one the arm reaches best from the posture the act enters with
 * (`HumanGrasp.reachable`: the arm's fit error over the grasp and its keys,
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
 * Refuses with `affordance` (axis `use`) when no grasp holds the use.
 */
export function motionHumanGripChoice(
  context: IAutoMovieMotionHumanActionContext,
  props: motionHumanGripChoice.IProps,
): motionHumanGripChoice.IChosen {
  const target: IAutoMovieMotionHumanGrasp.ITarget = HumanGrasp.target(
    context,
    props.prop,
    props.site,
    context.start + props.seconds,
  );
  const grip: AutoMovieGripKind = props.grip ?? target.grip;
  const affordance: IAutoMovieAffordance | undefined = context
    .prop(props.prop)
    .prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === props.site,
    );
  const family: IHumanGripCandidatesFamily =
    humanGripCandidatesOf(context.body, {
      target,
      side: props.side,
      grip,
      symmetry: affordance?.symmetry ?? "none",
      // A straight bar is taken from its declared end, the other end searched
      // only where none of the first is admitted.
      ...(affordance?.length === undefined
        ? {}
        : { length: affordance.length }),
    });
  const turns: readonly number[] =
    props.use === undefined ? family.turns : HumanGraspUse.AROUND;
  const tilts: readonly number[] =
    props.use === undefined ? family.tilts : HumanGraspUse.OBLIQUE;
  function wristAt(
    turn: number,
    tilt: number,
  ): IAutoMovieMotionHumanHand.IWrist {
    return HumanGrasp.hand(
      context.body,
      props.side,
      HumanGrasp.around(target, turn),
      tilt,
    );
  }
  function chosen(
    turn: number,
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ): motionHumanGripChoice.IChosen {
    return {
      wrist,
      approach: HumanGrasp.around(target, turn).approach,
      grip,
      colliders: target.colliders,
      aperture: target.width,
      ...(affordance === undefined
        ? {}
        : {
            freedom: humanContactFreedom({
              body: context.body,
              side: props.side,
              affordance,
              grip,
              axis: HumanGrasp.around(target, turn).axis,
              hand: wrist.rotation,
            }),
          }),
    };
  }
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.hang(
    context.body,
    posture,
    props.side,
  );
  const present:
    | ((
        wrist: IAutoMovieMotionHumanHand.IWrist,
      ) => IAutoMovieMotionHumanGrasp.IKey)
    | undefined =
    props.use === undefined
      ? undefined
      : HumanGraspUse.prepare(
          {
            context,
            prop: props.prop,
            handle: props.site,
            side: props.side,
            use: props.use,
          },
          context.prop(props.prop).frame(context.start + props.seconds),
        );
  const required: IAutoMovieMotionHumanGrasp.IReachableRequired | undefined =
    present === undefined
      ? undefined
      : {
          bound: 1,
          measure: (
            _keys: readonly number[],
            judged: readonly number[],
            bounds: readonly number[],
          ): number =>
            judged.reduce(
              (worst: number, j: number, i: number): number =>
                Number.isNaN(j)
                  ? worst
                  : Math.max(
                      worst,
                      j /
                        (bounds[i] === Infinity
                          ? StrikingRoll.MISS
                          : bounds[i]!),
                    ),
              0,
            ),
        };
  const search: ReturnType<typeof HumanGraspSearch> = HumanGraspSearch(
    context.body,
    posture,
    props.side,
    bend,
    true,
  );
  const rides: readonly IAutoMovieRigidTransform[] = props.rides ?? [];
  const stroke:
    | ((
        wrist: IAutoMovieMotionHumanHand.IWrist,
        shown: IAutoMovieMotionHumanHand.IWrist,
      ) => Generator<IAutoMovieMotionHumanGrasp.IKey>)
    | undefined =
    present === undefined && rides.length === 0
      ? undefined
      : function* (
          wrist: IAutoMovieMotionHumanHand.IWrist,
          shown: IAutoMovieMotionHumanHand.IWrist,
        ): Generator<IAutoMovieMotionHumanGrasp.IKey> {
          // The prop rides the asked wrist rigidly to each later placement,
          // as an attached body rides its link (MoveIt `AttachedBody`): the
          // same grasp must hold the hand there too.
          for (const ride of rides) {
            const carried: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.compose(
              ride,
              { position: wrist.point, rotation: wrist.rotation },
            );
            yield {
              posture,
              wrist: { point: carried.position, rotation: carried.rotation },
              bend,
            };
          }
          // The tool is rigid in the hand the arm shows at the grasp.
          if (present !== undefined) yield present(shown);
        };
  function rank(
    tried: readonly number[],
    turned: readonly number[],
  ): IAutoMovieMotionHumanGrasp.IReach {
    return search(
      wristAt,
      tried,
      stroke,
      turned,
      required,
      (wrist: IAutoMovieMotionHumanHand.IWrist): boolean =>
        family.closed(wrist) !== null,
    );
  }
  // Without a use, the grasp as declared is taken where the arm holds it, and
  // every later placement it rides to, to the planner's own tolerances (a
  // millimetre, and the angle a joint is resolved to), and the family is
  // searched only where it does not: the declared grip first, as a pick-up
  // takes it, every turn and tilt fitted only for a grip the wrist cannot
  // hold as declared.
  const tolerance: number =
    HumanArmTrajectoryTerms.TOLERANCE + AutoMovieEngineRomTolerance;
  const declared: IAutoMovieMotionHumanGrasp.IReach | undefined =
    present === undefined ? rank([0], [0]) : undefined;
  // A carry's arm readers, prepared at its first strain read.
  let resolution: IAutoMoviePoseResolution.Getter | undefined;
  let readArm: IHumanPoseBones | undefined;
  const held: boolean =
    declared !== undefined &&
    declared.miss <= tolerance &&
    family.closed(declared.wrist) !== null;
  const reached: IAutoMovieMotionHumanGrasp.IReach =
    present === undefined && rides.length > 0 && family.other.length > 0
      ? carried()
      : ((held ? declared : nearest()) ?? widened());
  // A straight bar carried on to later placements is judged by the task it
  // must serve, not by its approach alone (Li and Sastry 1988, "Task-oriented
  // optimal grasping by multifingered robot hands", IEEE J. Robot. Autom.
  // 4(1):32): the grasp chosen as without a carry is kept unless its carry
  // leaves the hand's turn unmade at a placement, the forearm and the wrist
  // unable to turn the hand there inside their ranges' reserve (the strain an
  // elbow is placed by, `AutoMovieMotionHumanBend.strainOf`, at least
  // `motionHumanBendStrain.UNMADE`). Only then is the other end searched, as
  // GraspIt widens its search only when the ranked grasps fail, and taken
  // where its grasp holds and its carry strains the arm less.
  function carried(): IAutoMovieMotionHumanGrasp.IReach {
    const own: IAutoMovieMotionHumanGrasp.IReach =
      (held ? declared : nearest()) ?? widened();
    if (family.other.includes(own.tilt)) return own;
    const strain: number = strained(own);
    if (strain < motionHumanBendStrain.UNMADE) return own;
    // One ranked search of the other end, its best taken only where it holds.
    const far: IAutoMovieMotionHumanGrasp.IReach = rank(family.other, turns);
    return far.miss <= tolerance &&
      family.closed(far.wrist) !== null &&
      strained(far) < strain
      ? far
      : own;
  }
  // The arm's strain over a grasp's carry: at each placement the prop rides
  // to, the arm fitted to the wrist it carries there, its elbow left to the
  // body, and the strain of its upper and lower arm.
  function strained(reach: IAutoMovieMotionHumanGrasp.IReach): number {
    const limb: "leftArm" | "rightArm" =
      props.side === "left" ? "leftArm" : "rightArm";
    let sum: number = 0;
    for (const ride of rides) {
      const placed: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.compose(ride, {
        position: reach.wrist.point,
        rotation: reach.wrist.rotation,
      });
      const strain: ((upper: IAutoMovieQuaternion, lower: IAutoMovieQuaternion, lowerWorld: IAutoMovieQuaternion) => number) | null =
        AutoMovieMotionHumanBend.strainOf({
          body: context.body,
          side: props.side,
          rotation: placed.rotation,
        });
      if (strain === null) return 0;
      // Only the arm is resolved, as the grasp search resolves it.
      resolution ??= prepareHumanPoseResolution();
      readArm ??= preparePoseBones(context.body, ARM[props.side]);
      const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = readArm(
        resolveHumanPosture(
          context.body,
          {
            ...posture,
            limbs: {
              ...posture.limbs,
              [limb]: {
                point: placed.position,
                rotation: placed.rotation,
                bend,
                elbow: "strain",
              },
            },
          },
          undefined,
          undefined,
          resolution,
          ARM[props.side],
        ).pose,
        resolution(),
      );
      const lower: IAutoMovieResolvedBone = bones.get(`${props.side}LowerArm`)!;
      sum += strain(
        bones.get(`${props.side}UpperArm`)!.localRotation,
        lower.localRotation,
        lower.worldRotation,
      );
    }
    return sum;
  }
  // The family ranked by cost: a straight bar's declared end, and its other
  // end only where the first ranking's grasp is not admissible (its closure
  // ends inside the object, or the arm does not hold it to the tolerances the
  // declared grasp is held to), as GraspIt's planner widens its search only
  // when the ranked grasps fail (`src/EGPlanner/onLineGraspInterface.cpp`,
  // 83a6d4c). Then the grasp the arm holds is taken, else one whose closure
  // ends clear, else the one the arm misses least.
  function widened(): IAutoMovieMotionHumanGrasp.IReach {
    const first: IAutoMovieMotionHumanGrasp.IReach = rank(tilts, turns);
    if (props.use !== undefined || family.other.length === 0) return first;
    const firstClosed: boolean = family.closed(first.wrist) !== null;
    if (firstClosed && first.miss <= tolerance) return first;
    const second: IAutoMovieMotionHumanGrasp.IReach = rank(family.other, turns);
    const secondClosed: boolean = family.closed(second.wrist) !== null;
    return (secondClosed && second.miss <= tolerance) ||
      (secondClosed && !firstClosed) ||
      (secondClosed === firstClosed && second.miss < first.miss)
      ? second
      : first;
  }
  // A grasp the later placements turn away from its declared one: the
  // candidates nearest the declared grasp first, the first whose closure ends
  // clear and whose arm holds the grasp and every placement to the same
  // tolerances taken, as GraspIt takes the first reachable grasp of its
  // ranked list (`src/EGPlanner/onLineGraspInterface.cpp`, 83a6d4c); a
  // straight bar's other end only after none of the declared end's holds.
  // The whole family is ranked by cost only when none holds.
  function nearest(): IAutoMovieMotionHumanGrasp.IReach | undefined {
    if (present !== undefined || rides.length === 0) return undefined;
    return nearestOf(tilts) ?? nearestOf(family.other);
  }
  function nearestOf(
    tried: readonly number[],
  ): IAutoMovieMotionHumanGrasp.IReach | undefined {
    const order: [number, number][] = turns
      .flatMap((turn: number): [number, number][] =>
        tried.map((tilt: number): [number, number] => [turn, tilt]),
      )
      .filter(
        ([turn, tilt]: [number, number]): boolean => turn !== 0 || tilt !== 0,
      )
      .sort(
        (a: [number, number], b: [number, number]): number =>
          Math.abs(a[0]) + Math.abs(a[1]) - (Math.abs(b[0]) + Math.abs(b[1])),
      );
    for (const [turn, tilt] of order) {
      if (family.closed(wristAt(turn, tilt)) === null) continue;
      const reach: IAutoMovieMotionHumanGrasp.IReach = search(
        wristAt,
        [tilt],
        stroke,
        [turn],
      );
      if (reach.miss <= tolerance) return reach;
    }
    return undefined;
  }
  if (
    required !== undefined &&
    props.use !== undefined &&
    required.measure(reached.keys, reached.judged, reached.bounds) >
      required.bound
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "use",
      value: props.use.line,
      reason: `no grasp of ${props.prop}'s ${props.site} the arm reaches also holds it presented for its use`,
      fix: "grip another affordance, name another use line, or grip without use",
    });
  return chosen(reached.turn, taken(reached));

  // The hand a grasp closes on: the asked one where the arm holds it, else the
  // one the arm shows for it, when its closure ends clear and it lies within
  // what a camera tells from the asked one (`AutoMovieEngineFilmTolerance.SITE`
  // and `SITE_ATTITUDE`). The prop is then held exactly as that hand takes it,
  // as GraspIt closes the fingers on the part from the pose the hand reached
  // (83a6d4c, `src/EGPlanner/energy/autoGraspQualityEnergy.cpp`) and MoveIt
  // accepts an approximate IK solution for a grasp (5399d299,
  // `KinematicsQueryOptions::return_approximate_solution`,
  // `kinematics_base.hpp`). A hand farther off is the planner's to refuse.
  function taken(
    reach: IAutoMovieMotionHumanGrasp.IReach,
  ): IAutoMovieMotionHumanHand.IWrist {
    const { wrist, shown } = reach;
    return reach.keys[0]! > tolerance &&
      AutoMovieEngineVector3.distance(shown.point, wrist.point) <=
        AutoMovieEngineFilmTolerance.SITE &&
      AutoMovieEngineQuaternion.angle(shown.rotation, wrist.rotation) <=
        (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180 &&
      family.closed(shown) !== null
      ? shown
      : wrist;
  }
}

/*
 * The arm's segments its strain is read from, by side.
 */
const ARM: Readonly<
  Record<AutoMovieHumanSide, ReadonlySet<AutoMovieHumanoidBone>>
> = {
  left: new Set<AutoMovieHumanoidBone>(["leftUpperArm", "leftLowerArm"]),
  right: new Set<AutoMovieHumanoidBone>(["rightUpperArm", "rightLowerArm"]),
};

export namespace motionHumanGripChoice {
  /*
   * The grasp asked: the prop, its affordance, the hand, the grip kind, the
   * later use (none when absent) and the closing second since the action's
   * start.
   */
  export interface IProps {
    prop: string;
    site: string;
    side: AutoMovieHumanSide;
    grip?: AutoMovieGripKind;
    use?: IAutoMovieMotionHumanGraspUse.IUse;
    seconds: number;
    /*
     * The world motions the gripped prop makes after the closure to fixed
     * placements, each from its frame at the closure to its frame there.
     * The hand rides each rigidly, so the grasp is judged there too. None
     * when absent.
     */
    rides?: readonly IAutoMovieRigidTransform[];
  }

  /*
   * The chosen grasp: the wrist, the grip kind, the part's colliders, the
   * grasped width and the freedom the affordance leaves at that wrist.
   */
  export interface IChosen {
    wrist: IAutoMovieMotionHumanHand.IWrist;
    /* The unit direction the hand arrives along, into the part, world. */
    approach: IAutoMovieVector3;
    grip: AutoMovieGripKind;
    colliders: IAutoMovieMotionHumanGrasp.ITarget["colliders"];
    aperture: number;
    freedom?: ReturnType<typeof humanContactFreedom>;
  }
}
