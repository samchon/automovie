import type { IConeProjection } from "./IConeProjection";
import type { IWrenchCone } from "./IWrenchCone";
import { projectOnCone } from "./projectOnCone";

/**
 * Tell how far a wrench lies outside what contacts can give, and the plane that parts it
 * from them.
 *
 * The parts that nothing gives are not counted. They are asked by rows of their own.
 *
 * @param wrench In the units of the cone.
 * @returns Nothing where the search for the nearest wrench did not end.
 */
export function findWrenchPlane(
  { ways, rest, ends, loose }: Pick<IWrenchCone, "ways" | "rest" | "ends" | "loose">,
  wrench: readonly number[],
): { readonly away: number; readonly plane: readonly number[] } | undefined {
  let left: readonly number[] = wrench.map((one, row) => (loose && row === 5
    ? 0
    : one - rest[row]!));
  for (const direction of ends) {
    const along: number = direction.reduce(
      (sum, one, row) => sum + one * left[row]!,
      0,
    );
    left = left.map((one, row) => one - along * direction[row]!);
  }
  const found: IConeProjection | undefined = projectOnCone(ways, left);
  if (!found) return undefined;
  const away: number = Math.hypot(...found.away);
  return {
    away,
    plane: away > 0 ? found.away.map((one) => one / away) : found.away,
  };
}
