import type {
  IAutoMovieViewAxis,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

/**
 * Read actual available station2 at the rail, midpoint and tip and reject
 * inconsistent constant-direction/frame premises. These finite checks are not
 * a global proof for arbitrary supplied callbacks. Foreign source exceptions
 * propagate, and unavailable derivatives never become zero.
 */
export function humanNativeProjectionPathStraight(
  original: IAutoMovieViewAxis.IAxis,
  rail: number,
  tip: number,
  onRead?: () => void,
): IAutoMovieViewAxisJet.IJet {
  if (original.jet === undefined)
    throw new Error(
      "Native projection path requires actual original axis2",
    );
  onRead?.();
  const baseline: IAutoMovieViewAxisJet.IJet | null = original.jet(rail);
  if (baseline === null)
    throw new Error(
      "Native projection path original rail axis2 is unavailable",
    );
  for (const station of [rail, rail + (tip - rail) / 2, tip]) {
    if (station !== rail) onRead?.();
    const jet: IAutoMovieViewAxisJet.IJet | null =
      station === rail ? baseline : original.jet(station);
    if (jet === null)
      throw new Error(
        "Native projection path original axis2 is unavailable at " +
          station,
      );
    for (const key of ["origin", "u", "v"] as const) {
      if (
        jet.second[key].some((x: number): boolean => x !== 0)
      )
        throw new Error(
          "Native projection path needs a straight constant-frame original",
        );
      for (let i: number = 0; i < 3; i++)
        if (
          key === "origin"
            ? jet.first[key][i] !== baseline.first[key][i]
            : jet.first[key][i] !== 0 ||
              jet.value[key][i] !== baseline.value[key][i]
        )
          throw new Error(
            "Native projection path original direction or frame varies",
          );
    }
  }
  return baseline;
}
