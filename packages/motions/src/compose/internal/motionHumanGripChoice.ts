import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HumanGrasp } from "../../handling/internal/HumanGrasp";
import { HumanGraspSearch } from "../../handling/internal/HumanGraspSearch";
import { HumanGraspUse } from "../../handling/internal/HumanGraspUse";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPropFrame } from "../../perform/internal/HumanPropFrame";
import { HumanArmTrajectoryTerms } from "../../posture/internal/HumanArmTrajectoryTerms";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { AutoMovieMotionHumanContact } from "./AutoMovieMotionHumanContact";
import { AutoMovieMotionHumanGripCandidates } from "./AutoMovieMotionHumanGripCandidates";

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
 * (`HumanGraspUse.prepare`). A straight bar (a declared `length`) is taken
 * from the end on the arm's own side, read from the entry posture
 * (`AutoMovieMotionHumanGripCandidates.end`). An affordance its shape takes one
 * way alone (no symmetry, no tilt) is taken so, with no fit.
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
  const family: AutoMovieMotionHumanGripCandidates.IFamily =
    AutoMovieMotionHumanGripCandidates.of(context.body, {
      target,
      side: props.side,
      grip,
      symmetry: affordance?.symmetry ?? "none",
      // A straight bar is taken from the end on the arm's own side, read from
      // the posture the grasp is reached from (`AutoMovieMotionHumanGripCandidates.end`).
      ...(affordance?.length === undefined
        ? {}
        : { length: affordance.length }),
      posture: context.entry.posture,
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
            freedom: AutoMovieMotionHumanContact.freedom({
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
  // One grasp only: nothing to rank.
  if (props.use === undefined && turns.length === 1 && tilts.length === 1)
    return chosen(turns[0]!, wristAt(turns[0]!, tilts[0]!));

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
  const required: Parameters<typeof HumanGrasp.reachable>[8] =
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
            const carried: IAutoMovieRigidTransform = HumanPropFrame.compose(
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
    HumanArmTrajectoryTerms.TOLERANCE + HumanArmTrajectoryTerms.TURN;
  const declared: IAutoMovieMotionHumanGrasp.IReach | undefined =
    present === undefined ? rank([0], [0]) : undefined;
  const reached: IAutoMovieMotionHumanGrasp.IReach =
    (declared !== undefined &&
    declared.miss <= tolerance &&
    family.closed(declared.wrist) !== null
      ? declared
      : nearest()) ?? rank(tilts, turns);
  // A grasp the later placements turn away from its declared one: the
  // candidates nearest the declared grasp first, the first whose closure ends
  // clear and whose arm holds the grasp and every placement to the same
  // tolerances taken, as GraspIt takes the first reachable grasp of its
  // ranked list (`src/EGPlanner/onLineGraspInterface.cpp`, 83a6d4c). The
  // whole family is ranked by cost only when none holds.
  function nearest(): IAutoMovieMotionHumanGrasp.IReach | undefined {
    if (present !== undefined || rides.length === 0) return undefined;
    const order: [number, number][] = turns
      .flatMap((turn: number): [number, number][] =>
        tilts.map((tilt: number): [number, number] => [turn, tilt]),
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
  return chosen(reached.turn, reached.wrist);
}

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
    freedom?: ReturnType<typeof AutoMovieMotionHumanContact.freedom>;
  }
}
