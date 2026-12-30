import type { IAutoMovieStagedMotion } from "@automovie/interface";

/** Checked existence intervals follow one another in time, including across gaps. */
export function firstExistence(
  { bodies }: Pick<IAutoMovieStagedMotion, "bodies">,
): (body: number) => number {
  return (body) => bodies[body]!.exists[0]?.start ?? Infinity;
}
