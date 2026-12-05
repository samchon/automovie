import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanBase, IAutoMovieMotionHumanBrace, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionHumanBalance } from "@automovie/interface";
import { expectHumanBase } from "../entry-support/expectHumanBase";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { prepareBrace } from "../floor-support/bracing/prepareBrace";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareBaseBracePalms } from "../material-contact/geometry/prepareBaseBracePalms";
import { fromClock as humanPhysicsFromClock } from "../law/human-physics/fromClock";

/**
 * Step into a wide, lowered stance with the palms raised toward the force.
 */
export function baseBrace<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IBrace<Instant>,
  anticipation: Pick<
    IAutoMovieMotionHumanBrace.IParams,
    "target" | "balance"
  >,
): IAutoMovieMotionHumanPreparedPart {
  expectHumanBase(context, "standing");
  const set: number = AutoMovieMotionHumanRefusal.Bound.above(
    "time",
    props.phases.time(props.time),
    0,
    "s",
  );
  const window: IAutoMovieMotionHumanBalance.Window = humanPhysicsFromClock(
    anticipation,
    {},
    context.offset,
    props.phases,
    context.time,
  );
  const palms: ReturnType<typeof prepareBaseBracePalms> | undefined =
    props.palms === undefined
      ? undefined
      : prepareBaseBracePalms(
          context,
          props.phases,
          props.time,
          props.palms,
          set,
          window,
        );
  const stance: IHumanPlan = prepareBrace(context, {
    end: props.phases.end,
    set,
    kind: props.kind,
    toward: anticipation.target,
    ...(anticipation.balance === undefined ? {} : { balanceWindow: window }),
  });
  const base: IAutoMovieMotionHumanPreparedPart = prepareHumanPlan({
    ...stance,
    events: [{ name: "set", time: set }],
  });
  return palms === undefined ? base : palms(base);
}
