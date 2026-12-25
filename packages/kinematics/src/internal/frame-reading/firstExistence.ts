import type { IAutoMovieStagedMotion } from "@automovie/interface";

/** Prepare the first second at which each body of a motion exists. */
export function firstExistence(
  { bodies }: Pick<IAutoMovieStagedMotion, "bodies">,
): (body: number) => number {
  return (body) =>
    Math.min(...bodies[body]!.exists.map(({ start }) => start));
}
