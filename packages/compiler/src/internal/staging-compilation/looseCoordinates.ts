import type { IAutoMovieResolvedBody } from "@automovie/interface";

import { looseLinks } from "./looseLinks";

/**
 * Numbers of the coordinates whose joint moves by its mechanics, rising.
 *
 * @param part Number of one loose part, or `null` for all that the body simulates.
 */
export function looseCoordinates(
  { rig, simulates = [] }: Pick<IAutoMovieResolvedBody, "rig" | "simulates">,
  part: number | null = null,
): readonly number[] {
  const links: ReadonlySet<number> = new Set(
    (part === null ? simulates : [part]).flatMap((one) => looseLinks(rig, one)),
  );
  return [...links].sort((a, b) => a - b).flatMap((link) => {
    const { first, count } = rig.links[link]!;
    return Array.from({ length: count }, (_, index) => first + index);
  });
}
