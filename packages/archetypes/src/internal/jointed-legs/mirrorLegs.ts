import type { IJointedLeg } from "./IJointedLeg";

/**
 * A left leg and its mirror image on `-X` for each stated leg.
 *
 * @param name The legs' name after the side, such as `Leg`; they are numbered
 *   from 1 when there are several.
 * @param legs The left legs' joints, as `IJointedLeg.points`.
 * @param rides The joint that carries each pair, in their order; the root
 *   when absent.
 * @returns The legs, pair by pair.
 */
export function mirrorLegs(
  name: string,
  legs: readonly (readonly IJointedLeg.Point[])[],
  rides?: readonly string[],
): IJointedLeg[] {
  return legs.flatMap((points, index) =>
    (
      [
        ["left", 1],
        ["right", -1],
      ] as const
    ).map(([side, sign]) => ({
      id: `${side}${name}${legs.length > 1 ? index + 1 : ""}`,
      side,
      rides: rides === undefined ? null : rides[index]!,
      points: points.map(([x, y, z]) => [sign * x, y, z] as const),
    })),
  );
}
