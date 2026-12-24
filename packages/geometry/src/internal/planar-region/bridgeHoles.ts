import type {
  IAutoMovieRegionRing,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IPlanarHoleBridge } from "./IPlanarHoleBridge";
import { bridgeIsClear } from "./bridgeIsClear";
import { bridgeIsOpen } from "./bridgeIsOpen";
import { cornerFaces } from "./cornerFaces";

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
 * whose rings do not cross has a bridge.
 *
 * A hole that touches the ring in a corner hangs there without a bridge. The
 * corners of both rings at that place count as one, the first of them.
 *
 * @returns The one ring, or `null` when two rings cross.
 */
export function bridgeHoles(
  points: readonly IAutoMovieVector2[],
  rings: readonly IAutoMovieRegionRing[],
): number[] | null {
  const places: Map<string, number> = new Map();
  const loops: number[][] = rings.map((span: IAutoMovieRegionRing): number[] =>
    Array.from(
      { length: span.count },
      (_unused: unknown, index: number): number => {
        const corner: number = span.start + index;
        if (rings.length === 1) return corner;
        const place: string = `${points[corner]!.x},${points[corner]!.y}`;
        const known: number | undefined = places.get(place);
        if (known === undefined) places.set(place, corner);
        return known ?? corner;
      },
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
    const touch: IPlanarHoleBridge | undefined = find(
      (hole: number, at: number, from: number): boolean => {
        const loop: readonly number[] = loops[hole]!;
        return (
          ring[at] === loop[from] &&
          cornerFaces(points, ring, at, points[loop[(from + 1) % loop.length]!]!)
        );
      },
    );
    const bridge: IPlanarHoleBridge | undefined =
      touch ??
      find((hole: number, at: number, from: number): boolean =>
        bridgeIsClear(points, shapes, ring, loops, pending, hole, at, from),
      ) ??
      find((hole: number, at: number, from: number): boolean =>
        bridgeIsOpen(points, ring, loops, pending, hole, at, from),
      );
    if (bridge === undefined) return null;
    const hole: number = bridge.hole;
    const rotated: number[] = [
      ...loops[hole]!.slice(bridge.from),
      ...loops[hole]!.slice(0, bridge.from),
    ];
    const anchor: number = ring[bridge.at]!;
    const tail: number[] = ring.splice(bridge.at + 1);
    if (touch === undefined) ring.push(...rotated, rotated[0]!, anchor);
    else ring.push(...rotated.slice(1), anchor);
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
