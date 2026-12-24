import type {
  IAutoMovieVector2,
  IAutoMovieRegionRing,
} from "@automovie/interface";

import type { IPlanarHoleBridge } from "./IPlanarHoleBridge";
import { bridgeIsClear } from "./bridgeIsClear";
import { bridgeIsOpen } from "./bridgeIsOpen";

/**
 * Fold every hole into the outer ring along a bridge nothing else crosses.
 *
 * The bridge is a segment travelled in both directions, so the region becomes
 * one ring an ear clipper can consume while the void stays a void: the two
 * traversals meet nothing between them. Pending holes are searched in declared
 * order for a visible bridge. A sheltered hole waits until the hole screening
 * it joins the outer boundary, so declaration order cannot make a valid region
 * impossible. A bridge that stands clear of the rounding of its corners and
 * leaves a corner that carries none comes first. Where there is none, the exact
 * sides decide, and a corner may carry more than one: by them every region
 * whose rings neither cross nor touch has a bridge.
 *
 * @throws {Error} When two rings cross or touch.
 */
export function bridgeHoles(
  points: readonly IAutoMovieVector2[],
  rings: readonly IAutoMovieRegionRing[],
): number[] {
  const loops: number[][] = rings.map((span: IAutoMovieRegionRing): number[] =>
    Array.from(
      { length: span.count },
      (_unused: unknown, index: number): number => span.start + index,
    ),
  );
  const shapes: IAutoMovieVector2[][] = rings.map(
    (span: IAutoMovieRegionRing): IAutoMovieVector2[] =>
      points.slice(span.start, span.start + span.count),
  );
  const ring: number[] = [...loops[0]!];
  const pending: Set<number> = new Set(
    Array.from(
      { length: loops.length - 1 },
      (_: unknown, index: number): number => index + 1,
    ),
  );
  while (pending.size !== 0) {
    const bridge: IPlanarHoleBridge | undefined =
      find((hole: number, at: number, from: number): boolean =>
        bridgeIsClear(points, shapes, ring, loops, pending, hole, at, from),
      ) ??
      find((hole: number, at: number, from: number): boolean =>
        bridgeIsOpen(points, ring, loops, pending, hole, at, from),
      );
    if (bridge === undefined)
      throw new Error(
        "polygon triangulation could not find a visible hole bridge",
      );
    const hole: number = bridge.hole;
    const rotated: number[] = [
      ...loops[hole]!.slice(bridge.from),
      ...loops[hole]!.slice(0, bridge.from),
    ];
    const anchor: number = ring[bridge.at]!;
    const tail: number[] = ring.splice(bridge.at + 1);
    for (const index of rotated) ring.push(index);
    ring.push(rotated[0]!, anchor);
    for (const index of tail) ring.push(index);
    pending.delete(hole);
  }
  return ring;

  function find(
    fits: (hole: number, at: number, from: number) => boolean,
  ): IPlanarHoleBridge | undefined {
    for (const hole of pending)
      for (let at: number = 0; at < ring.length; ++at)
        for (let from: number = 0; from < loops[hole]!.length; ++from)
          if (fits(hole, at, from)) return { hole, at, from };
    return undefined;
  }
}
