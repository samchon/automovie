import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * Choose the chains whose rule for the free turn counts.
 *
 * A rule counts where something holds the place of the chain's site, where the whole chain
 * is unknown, and where nobody states a value that moves the named joint. A stated one says
 * already where that joint stands.
 *
 * @param begin Number of the first of them in the ground. The others follow downwards.
 */
export function chooseBends(
  bodies: readonly IPoseProblem.IBody[],
  freedoms: readonly IPoseProblem.IFreedom[],
  asks: Iterable<readonly StatementAsk[]>,
  begin: number,
): readonly IPoseProblem.IBend[] {
  const held: readonly IAutoMovieResolvedFrame[] = [...asks].flat().flatMap(
    (ask): readonly IAutoMovieResolvedFrame[] => {
      if (ask.type === "place") return ask.shift ? [ask.frame, ask.in] : [];
      return ask.type === "hold" && ask.directions.slice(0, 3).some((
        direction,
      ) => direction !== null)
        ? [ask.a, ask.b]
        : [];
    },
  );
  const found: IPoseProblem.IBend[] = [];
  for (const [place, { body, rig, columns }] of bodies.entries())
    for (const [end, { site, links, coordinates, bend }] of rig.ends.entries()) {
      if (bend < 0 || rig.sites[site]!.link < 0) continue;
      const holds: boolean = held.some(
        (frame) => frame.type === "fixed" && frame.body === body && (frame.site === site || frame.link === rig.sites[site]!.link),
      );
      if (
        !holds ||
        coordinates.some((coordinate: number): boolean => columns[coordinate]! < 0)
      )
        continue;
      // The joint is carried by the links before its own, and its own values turn only what lies behind it.
      const carriers: readonly number[] = [...links].filter(
        (link: number) => link < bend,
      );
      const stated: boolean = carriers.some((link: number): boolean => {
        const { first, count } = rig.links[link]!;
        return Array.from({ length: count }, (
          _: unknown,
          index: number,
        ): number => columns[first + index]!).some(
          (unknown: number) => !freedoms[unknown]!.habit,
        );
      });
      if (carriers.length > 0 && !stated)
        found.push({ number: begin - 2 * found.length, body: place, end });
    }
  return found;
}
