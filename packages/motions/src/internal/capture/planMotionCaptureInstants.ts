import type { IAutoMovieMotionHumanPlanMotionCaptureInstants } from "@automovie/interface";

/**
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
  const byMillisecond: Record<string, IPlanMotionCaptureInstantsInstant> = {};
  // The one scan of the case's list, where it enters: each instant's
  // millisecond text is written once, when the instant is first listed.
  for (const item of times) {
    const millisecond: string = item.time.toFixed(3);
    const known: IPlanMotionCaptureInstantsInstant | undefined =
      byMillisecond[millisecond];
    if (known === undefined) {
      const instant: IPlanMotionCaptureInstantsInstant = {
        time: item.time,
        labels: [item.label],
      };
      byMillisecond[millisecond] = instant;
      instants.push(instant);
    } else if (!known.labels.includes(item.label))
      known.labels.push(item.label);
  }
  return instants.map(
    (
      instant: IPlanMotionCaptureInstantsInstant,
    ): IAutoMovieMotionHumanPlanMotionCaptureInstants.IResultItem => ({
      time: instant.time,
      label: instant.labels.join(" / "),
    }),
  );
}

/**
 * The record of `IPlanMotionCaptureInstantsInstant`'s site.
 */
type IPlanMotionCaptureInstantsInstant = {
  time: number;
  labels: string[];
};
