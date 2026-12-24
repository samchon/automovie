import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IBodyHolder } from "./IBodyHolder";
import type { ILinkWalk } from "./ILinkWalk";

/**
 * Walk from a link to the world and switch each unknown on the way: in, or out if it is
 * in. The root of a held body is no unknown. Its way leads down to the link that is held
 * and goes on at the link of the holder.
 *
 * A coordinate whose range is one value is a number and not an unknown.
 *
 * @param roots The numbering, by `numberUnknowns`.
 * @param holders What each body is fixed to, or `null`. No ring of holders is allowed.
 */
export function walkUp(
  { bodies }: IAutoMovieResolvedStaging,
  roots: Int32Array,
  holders: readonly (IBodyHolder | null)[],
  end: Pick<IAutoMovieResolvedReads.IEnd, "body" | "link">,
): ILinkWalk {
  const unknowns: Set<number> = new Set<number>();
  const passed: Set<number> = new Set<number>();
  let { body, link } = end;
  while (body >= 0) {
    passed.add(body);
    climb(body, link);
    const held: IBodyHolder | null = holders[body] ?? null;
    if (held === null) {
      unknowns.add(roots[body]!);
      break;
    }
    climb(body, held.link);
    [body, link] = [held.holder, held.on];
  }
  return { unknowns, bodies: passed };

  function climb(of: number, from: number): void {
    const { links, coordinates } = bodies[of]!.rig;
    for (let at: number = from; at >= 0; at = links[at]!.parent) {
      const { first, count } = links[at]!;
      for (
        let coordinate: number = first;
        coordinate < first + count;
        ++coordinate
      ) {
        const { least, most } = coordinates[coordinate]!;
        const unknown: number = roots[of]! + 1 + coordinate;
        if (least !== most && unknowns.delete(unknown) === false)
          unknowns.add(unknown);
      }
    }
  }
}
