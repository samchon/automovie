import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { HumanGrasp } from "../../handling/internal/HumanGrasp";
import { HumanGraspSearch } from "../../handling/internal/HumanGraspSearch";
import { HumanGraspUse } from "../../handling/internal/HumanGraspUse";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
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
 * part (Miller and Allen 2004).
 *
 * The grasps tried: without a use, the turns about the wrapped axis its
 * symmetry allows and, for a round part in a power grip, the tilts to the
 * palm's diagonal (`AutoMovieMotionHumanGripCandidates`); with a use, every
 * turn and the oblique tilts a use may need (`HumanGraspUse.AROUND`,
 * `OBLIQUE`), each also judged holding the tool presented on its use's line
 * (`HumanGraspUse.prepare`). An affordance its shape takes one way alone (no
 * symmetry, no tilt) is taken as declared, with no fit.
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
    .prop.affordances?.find((a: IAutoMovieAffordance): boolean => a.id === props.site);
  const family: AutoMovieMotionHumanGripCandidates.IFamily =
    AutoMovieMotionHumanGripCandidates.of(context.body, {
      target,
      side: props.side,
      grip,
      symmetry: affordance?.symmetry ?? "none",
    });
  const turns: readonly number[] =
    props.use === undefined ? family.turns : HumanGraspUse.AROUND;
  const tilts: readonly number[] =
    props.use === undefined ? family.tilts : HumanGraspUse.OBLIQUE;
  function wristAt(turn: number, tilt: number): IAutoMovieMotionHumanHand.IWrist {
    return HumanGrasp.hand(
      context.body,
      props.side,
      HumanGrasp.around(target, turn),
      tilt,
    );
  }
  function chosen(turn: number, wrist: IAutoMovieMotionHumanHand.IWrist): motionHumanGripChoice.IChosen {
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
    | ((wrist: IAutoMovieMotionHumanHand.IWrist) => IAutoMovieMotionHumanGrasp.IKey)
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
                      j / (bounds[i] === Infinity ? StrikingRoll.MISS : bounds[i]!),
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
  function rank(
    tried: readonly number[],
    turned: readonly number[],
  ): IAutoMovieMotionHumanGrasp.IReach {
    return search(
      wristAt,
      tried,
      function* (
        _wrist: IAutoMovieMotionHumanHand.IWrist,
        shown: IAutoMovieMotionHumanHand.IWrist,
      ): Generator<IAutoMovieMotionHumanGrasp.IKey> {
        // The tool is rigid in the hand the arm shows at the grasp.
        if (present !== undefined) yield present(shown);
      },
      turned,
      required,
      (wrist: IAutoMovieMotionHumanHand.IWrist): boolean =>
        family.closed(wrist) !== null,
    );
  }
  // Without a use, the grasp as declared is taken where the arm holds it to
  // the planner's own tolerances (a millimetre, and the angle a joint is
  // resolved to), and the family is searched only where it does not: the
  // declared grip first, as a pick-up takes it, every turn and tilt fitted
  // only for a grip the wrist cannot hold as declared.
  const declared: IAutoMovieMotionHumanGrasp.IReach | undefined =
    present === undefined ? rank([0], [0]) : undefined;
  const reached: IAutoMovieMotionHumanGrasp.IReach =
    declared !== undefined &&
    declared.miss <= HumanArmTrajectoryTerms.TOLERANCE + HumanArmTrajectoryTerms.TURN &&
    family.closed(declared.wrist) !== null
      ? declared
      : rank(tilts, turns);
  if (
    required !== undefined &&
    props.use !== undefined &&
    required.measure(reached.keys, reached.judged, reached.bounds) > required.bound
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
