import type { IAutoMovieMotionHumanPlanMotionCaptureInstants } from "@automovie/interface";

/*
 * The instants a motion case's capture draws, each named by the case's own
 * label: one per second written to the millisecond, the resolution a capture
 * names its cells at.
 *
 * Instants a case lists twice within one millisecond, such as a grip closing at
 * the same frame a release begins, are one still, kept at the first second
 * listed and named by every distinct label joined with `/`, so no beat's name
 * is lost. Order is the case's.
 * Parameter times: The case's instants, each with its label.
 * Returns: The instants drawn, with their labels.
 */
export function planMotionCaptureInstants(
  times: IAutoMovieMotionHumanPlanMotionCaptureInstants.ITimes,
): IAutoMovieMotionHumanPlanMotionCaptureInstants.IResult {
  const instants: IPlanMotionCaptureInstantsInstant[] = [];
  for (const time of times) {
    const known: IPlanMotionCaptureInstantsInstant | undefined = instants.find(
      (instant: IPlanMotionCaptureInstantsInstant): boolean =>
        instant.seconds.toFixed(3) === time.seconds.toFixed(3),
    );
    if (known === undefined)
      instants.push({ seconds: time.seconds, labels: [time.label] });
    else if (!known.labels.includes(time.label)) known.labels.push(time.label);
  }
  return instants.map(
    (
      instant: IPlanMotionCaptureInstantsInstant,
    ): IPlanMotionCaptureInstantsResult => ({
      seconds: instant.seconds,
      label: instant.labels.join(" / "),
    }),
  );
}

/*
 * The record of `IPlanMotionCaptureInstantsResult`'s site.
 */
type IPlanMotionCaptureInstantsResult = { seconds: number; label: string };

/*
 * The record of `IPlanMotionCaptureInstantsInstant`'s site.
 */
type IPlanMotionCaptureInstantsInstant = {
  seconds: number;
  labels: string[];
};

