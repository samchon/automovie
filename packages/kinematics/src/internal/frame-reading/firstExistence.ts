import type { IAutoMovieStagedMotion } from "@automovie/interface";

/** Prepare the first second at which each body of a motion exists. */
export function firstExistence(
  { bodies }: Pick<IAutoMovieStagedMotion, "bodies">,
): (body: number) => number {
  const first = new Map<number, number>();
  return (body) => {
    const known = first.get(body);
    if (known !== undefined) return known;
    let second = Infinity;
    for (const { start } of bodies[body]!.exists)
      second =
      Math.min(second, start);
    first.set(body, second);
    return second;
  };
}
