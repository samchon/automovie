import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import type { IWalkStationPlan } from "./walkStation";
import type { WalkStationHorizontalRoot } from "./walkStation";
import type { WalkStationHorizontalPoint } from "./walkStation";

/*
 * A stepping plan played on a tabulated clock: at each film second the body is
 * where the plan has it at the plan second the table gives, so the body can set
 * off late, slow, stand and hurry on its own footprints.
 *
 * The plan's footprints, path and poses are its own; only the film second at
 * which the body passes each of them is the table's. Between two entries the
 * plan second is linear in the film second.
 * Parameter plan: The stepping plan at its own pace.
 * Parameter step: Film seconds between two entries of the clock.
 * Parameter clock: The plan second at each film second `index * step`: 0 first, the
 * plan's duration last, never falling.
 * Returns: The plan on that clock, as long as the table, with its events,
 * contact windows and decisive instant moved to the first film second that
 * reaches them.
 */
export function prepareWalkPaced(
  plan: IWalkStationPlan,
  step: number,
  clock: readonly number[],
): IWalkStationPlan {
  const last: number = clock.length - 1;
  const end: number = last * step;
  if (last < 1) return plan;
  const toPlan: (film: number) => number = prepareToPlan(step, clock);
  const toFilm: (planned: number) => number = prepareToFilm(step, clock);
  function moved(ratio: number): number {
    return toFilm(ratio * plan.duration) / end;
  }
  const source: WalkStationHorizontalRoot | undefined = plan.horizontalRoot;
  return {
    ...plan,
    duration: end,
    events: plan.events.map(
      (e: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...e,
        share: moved(e.share),
      }),
    ),
    contacts: plan.contacts.map(
      (
        c: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow => ({
        ...c,
        from: moved(c.from),
        to: moved(c.to),
      }),
    ),
    // The contact is one of the events, moved with them.
    ...(plan.contact === undefined ? {} : { contact: plan.contact }),
    ...(source === undefined
      ? {}
      : {
          horizontalRoot: (film: number): WalkStationHorizontalPoint =>
            source(toPlan(film)),
        }),
    posture: (
      film: number,
      channels?: readonly AutoMovieMotionHumanChannel[],
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture =>
      plan.posture(toPlan(film), channels, projection),
  };
}

/*
 * The plan second at a film second.
 */
function prepareToPlan(
  step: number,
  clock: readonly number[],
): (film: number) => number {
  const last: number = clock.length - 1;
  return (film: number): number => {
    const entry: number = Math.min(last, Math.max(0, film / step));
    const i: number = Math.min(last - 1, Math.floor(entry));
    return clock[i]! + (clock[i + 1]! - clock[i]!) * (entry - i);
  };
}

/*
 * The first film second at which the clock has reached a plan second.
 */
function prepareToFilm(
  step: number,
  clock: readonly number[],
): (planned: number) => number {
  const last: number = clock.length - 1;
  const reached: (planned: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      last,
      (index: number): number => clock[index]!,
    );
  return (planned: number): number => {
    if (planned <= clock[0]!) return 0;
    const high: number = reached(planned);
    const low: number = high - 1;
    const span: number = clock[high]! - clock[low]!;
    return (
      (low + (span < 1e-12 ? 1 : Math.min(1, (planned - clock[low]!) / span))) *
      step
    );
  };
}
