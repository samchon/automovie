import type { IAutoMovieHumanInput } from "@automovie/interface";

/** Keep calipers and unrelated postures out of each registered path's cache key. */
export function humanRigObservations(
  observations: readonly IAutoMovieHumanInput.IObservation[],
  posture: "T" | "bind",
): IAutoMovieHumanInput.IObservation[] {
  const result: IAutoMovieHumanInput.IObservation[] = [];
  for (const item of observations)
    if (item.posture === posture)
      result.push({
        joint: item.joint, posture, frame: item.frame, source: item.source, center: item.center,
        ...(item.toward ? { toward: item.toward } : {}),
        ...(item.transverse ? { transverse: item.transverse } : {}),
      });
  return result;
}
