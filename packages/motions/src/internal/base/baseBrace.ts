import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBrace,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPlan } from "../action-preparation/IHumanPlan";
import { prepareHumanPlan } from "../action-preparation/prepareHumanPlan";
import { expectHumanBase } from "../entry-support/expectHumanBase";
import { prepareBrace } from "../floor-support/bracing/prepareBrace";
import { fromClock as humanPhysicsFromClock } from "../law/human-physics/fromClock";
import { prepareBaseBracePalms } from "../material-contact/geometry/prepareBaseBracePalms";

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
