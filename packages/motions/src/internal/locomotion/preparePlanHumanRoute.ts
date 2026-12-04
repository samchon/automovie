import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import { prepareRoutedHumanTravel as prepareRouted } from "../gait-admission/prepareRoutedHumanTravel";

/*
 * A route's walks as the gait law plans them: one to the target, or, for a
 * route that passes a frame, one to that frame (passing the `via` frames) and
 * one on to the target stepped from the stance the first arrived in. The first
 * reads its targets at `t`, the second at `t` plus `on` of the first's length.
 */
export function preparePlanHumanRoute(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IRouteMeasure,
): (t: number, on: (first: number) => number) => IHumanPlan[] {
  if (props.pass === undefined) {
    const routed: (t: number) => IHumanPlan = prepareRouted(context, props);
    return (t: number): IHumanPlan[] => [routed(t)];
  }
  const toPass: (t: number) => IHumanPlan = prepareRouted(context, {
    ...props,
    target: props.pass,
  });
  const { via: _via, pass: _pass, ...rest }: IAutoMovieMotionHumanBase.IRouteMeasure =
    props;
  return (t, on) => {
    const first: IHumanPlan = toPass(t);
    const onward: IAutoMovieMotionHumanBase.IRouteMeasure = {
      ...rest,
      stance: first.posture(first.end),
    };
    return [first, prepareRouted(context, onward)(t + on(first.end))];
  };
}
