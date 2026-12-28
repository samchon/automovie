import type { IStandingBodies } from "./IStandingBodies";
import { strutBetween } from "./strutBetween";

/**
 * A thin thing that runs over several points, such as a strap or a rope, as one round rod
 * between each point and the next. It is drawn and weighs nothing.
 *
 * @param name What each rod's name begins with.
 * @param points At least two, none on the one before it.
 */
export function jointedRods(
  name: string,
  points: readonly IStandingBodies.Point[],
  radius: IStandingBodies.Measure,
  material: string,
): Readonly<Record<string, IStandingBodies.IWeighed>> {
  return Object.fromEntries(
    points.slice(1).map((to, k): [string, IStandingBodies.IWeighed] => [
      points.length > 2 ? `${name}${k}` : name,
      {
        ...strutBetween(points[k]!, to, radius),
        material,
        weight: { type: "drawing" },
      },
    ]),
  );
}
