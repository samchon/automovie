import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { answerWith } from "../finding-placing/answerWith";
import { findingsOf } from "../finding-placing/findingsOf";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { laterStretches } from "../leg-solving/laterStretches";
import { stretchesOf } from "../leg-solving/stretchesOf";
import { needsSolids } from "./needsSolids";
import { prepareSolids } from "./prepareSolids";

/**
 * Read how near the bodies come to each other in a movement.
 *
 * A step looks at every pair with one of its own bodies. A pair with a body whose movement is not
 * found yet waits for the step that finds it, so each pair is looked at when both ways are known.
 *
 * @param step Number of the step, or `null` for all bodies over their whole time.
 * @param last An earlier look at the same staging, or `null`. One at this very movement and these bodies
 *   is the answer.
 */
export function measureClearance(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  step: number | null,
  last: AutoMovieKinematicsClearanceMeasuring.ILast | null,
): IAutoMovieStagingResult<AutoMovieKinematicsClearanceMeasuring.ILast, AutoMovieKinematicsClearanceMeasuring.ILast> {
  const { passes, staging, schedule } = timed;
  const measure: boolean = needsSolids(staging, "measure");
  // With several steps only the final look can publish the moving spans.
  // No pair reads a step's spans when the staging asks for no distances.
  if (!measure && step !== null && timed.steps.length > 1)
    return { success: true, value: { schedule, pieces, moving: [], later: [], measured: [] } };
  const moving: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[] =
    step === null
      ? staging.bodies.map(({ from, to }, body) => ({
          body,
          interval: {
            start: schedule.seconds[from]!,
            end: schedule.seconds[to]!,
          },
        }))
      : stretchesOf(timed, step);
  if (!measure)
    return { success: true, value: { schedule, pieces, moving, later: [], measured: [] } };
  const later: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[] = step === null
    ? []
    : laterStretches(timed, step);
  if (
    last?.staging === staging &&
    last.schedule === schedule &&
    last.pieces === pieces &&
    isSame(last.moving, moving) &&
    isSame(last.later, later)
  )
    return last.findings ? answerWith(last, last.findings) : { success: true, value: last };
  const measured = passes.measureClearances(staging.staging.id, {
    staging,
    schedule,
    pieces,
    prepared: prepareSolids(timed).prepared,
    moving,
    later,
    // A finding belongs to the whole look. A different look must establish
    // its own answer before using any part of an incomplete measurement.
    last: last?.staging === staging && !last.findings ? last : null,
  });
  const findings = findingsOf(measured);
  return answerWith(
    {
      staging,
      schedule,
      pieces,
      moving,
      later,
      measured: measured.value ?? [],
      ...(findings.length && { findings }),
    },
    findings,
  );
}

/** Whether two looks ask for the same bodies over the same times. */
function isSame(
  before: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[],
  now: readonly AutoMovieKinematicsClearanceMeasuring.ISpan[],
): boolean {
  return before.length === now.length && before.every((
    { body, interval },
    index,
  ) => {
    const other: AutoMovieKinematicsClearanceMeasuring.ISpan = now[index]!;
    return body === other.body && Object.is(interval.start, other.interval.start) &&
      Object.is(interval.end, other.interval.end);
  });
}
