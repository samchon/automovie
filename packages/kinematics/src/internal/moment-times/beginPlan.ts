import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import type { IMomentPlan } from "./IMomentPlan";

/** The plan in which no event comes and nothing is called off. */
export function beginPlan({ moments, events, cuts }: AutoMovieKinematicsMomentTimes.IProps): IMomentPlan {
  return {
    seconds: moments.map(({ second }): number | null => second),
    never: new Set(events.map(({ moment }): number => moment)),
    cuts,
    left: new Set(),
    late: new Set(),
    inner: new Set(),
    now: null,
    before: null,
    wishes: new Map(),
    given: [],
    told: [],
  };
}
