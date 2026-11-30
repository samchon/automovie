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
import { HumanGrip } from "../../handling/internal/HumanGrip";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { AutoMovieMotionHumanContact } from "./AutoMovieMotionHumanContact";
import { AutoMovieMotionHumanGripCandidates } from "./AutoMovieMotionHumanGripCandidates";

/*
 * The grasp of an affordance chosen for a later use: among the turns about
 * the wrapped axis and the tilts about the approach a use may need
 * (`HumanGraspUse.AROUND`, `OBLIQUE`), the one the arm reaches best whose
 * grip also holds the tool presented on the line of its use
 * (`HumanGraspUse.prepare`), judged by the arm's fit over the grasp and the
 * presented key (`HumanGrasp.reachable`; Miller et al. 2003, grasps ranked by
 * reachability), each candidate admitted only where its closure ends clear of
 * the part (Miller and Allen 2004). The grasp is judged on the posture the
 * act enters with, the same posture a reach judges its goals on when the act
 * is built.
 *
 * Refuses with `affordance` (axis `use`) when no candidate holds the use.
 */
export function motionHumanGripUse(
  context: IAutoMovieMotionHumanActionContext,
  props: motionHumanGripUse.IProps,
): motionHumanGripUse.IChosen {
  const target: IAutoMovieMotionHumanGrasp.ITarget = HumanGrasp.target(
    context,
    props.prop,
    props.site,
    context.start + props.seconds,
  );
  const grip: AutoMovieGripKind = props.grip ?? target.grip;
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const bend: IAutoMovieVector3 = AutoMovieMotionHumanBend.hang(
    context.body,
    posture,
    props.side,
  );
  const closure: IAutoMovieRigidTransform = context
    .prop(props.prop)
    .frame(context.start + props.seconds);
  const present: (
    wrist: IAutoMovieMotionHumanHand.IWrist,
  ) => IAutoMovieMotionHumanGrasp.IKey = HumanGraspUse.prepare(
    {
      context,
      prop: props.prop,
      handle: props.site,
      side: props.side,
      use: props.use,
    },
    closure,
  );
  const required: NonNullable<Parameters<typeof HumanGrasp.reachable>[8]> = {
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
  const chosen: IAutoMovieMotionHumanGrasp.IReach = HumanGraspSearch(
    context.body,
    posture,
    props.side,
    bend,
    true,
  )(
    (turn: number, tilt: number): IAutoMovieMotionHumanHand.IWrist =>
      HumanGrasp.hand(
        context.body,
        props.side,
        HumanGrasp.around(target, turn),
        tilt,
      ),
    HumanGraspUse.OBLIQUE,
    function* (
      _wrist: IAutoMovieMotionHumanHand.IWrist,
      shown: IAutoMovieMotionHumanHand.IWrist,
    ): Generator<IAutoMovieMotionHumanGrasp.IKey> {
      // The tool is rigid in the hand the arm shows at the grasp.
      yield present(shown);
    },
    HumanGraspUse.AROUND,
    required,
    (wrist: IAutoMovieMotionHumanHand.IWrist): boolean =>
      Object.values(
        HumanGrip.close(context.body, props.side, grip, wrist, target.colliders)
          .gaps,
      ).every(
        (gap: number | undefined): boolean =>
          gap === undefined || gap >= -AutoMovieMotionHumanGripCandidates.CONTACT,
      ),
  );
  if (required.measure(chosen.keys, chosen.judged, chosen.bounds) > required.bound)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "use",
      value: props.use.line,
      reason: `no grasp of ${props.prop}'s ${props.site} the arm reaches also holds it presented for its use`,
      fix: "grip another affordance, name another use line, or grip without use",
    });
  const affordance: IAutoMovieAffordance | undefined = context
    .prop(props.prop)
    .prop.affordances?.find((a: IAutoMovieAffordance): boolean => a.id === props.site);
  const turned: IAutoMovieMotionHumanGrasp.ITarget = HumanGrasp.around(
    target,
    chosen.turn,
  );
  return {
    wrist: chosen.wrist,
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
            axis: turned.axis,
            hand: chosen.wrist.rotation,
          }),
        }),
  };
}

export namespace motionHumanGripUse {
  /*
   * The grasp asked: the prop, its affordance, the hand, the grip kind, the
   * use and the closing second since the action's start.
   */
  export interface IProps {
    prop: string;
    site: string;
    side: AutoMovieHumanSide;
    grip?: AutoMovieGripKind;
    use: IAutoMovieMotionHumanGraspUse.IUse;
    seconds: number;
  }

  /*
   * The chosen grasp: the wrist, the grip kind, the part's colliders, the
   * grasped width and the freedom the affordance leaves at that wrist.
   */
  export interface IChosen {
    wrist: IAutoMovieMotionHumanHand.IWrist;
    grip: AutoMovieGripKind;
    colliders: IAutoMovieMotionHumanGrasp.ITarget["colliders"];
    aperture: number;
    freedom?: ReturnType<typeof AutoMovieMotionHumanContact.freedom>;
  }
}
