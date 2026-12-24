import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentPlan } from "./IMomentPlan";
import { passBegin } from "./passBegin";

/**
 * The plan in which no event comes and nothing is called off, but for what has passed.
 *
 * What has passed keeps its seconds, and every other moment comes behind it.
 */
export function beginPlan(
  props: AutoMovieKinematicsMomentTimes.IProps,
): IMomentPlan {
  const { moments, events, cuts, past = null }: AutoMovieKinematicsMomentTimes.IProps = props;
  const plan: IMomentPlan = {
    seconds: moments.map(({ second }): number | null => second),
    never: new Set(events.map(({ moment }): number => moment)),
    cuts,
    left: new Set(),
    late: new Set(),
    passed: new Set(),
    inner: new Set(),
    now: null,
    before: null,
    wishes: new Map(),
    given: [],
    told: [],
  };
  return past === null ? plan : passBegin(props, plan, past);
}
