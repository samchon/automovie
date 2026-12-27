import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { segmentShare } from "../segment-geometry/segmentShare";

/**
 * Both ends of every held rim segment, and the band beside it on the flat cut.
 * Each particle occurs once, in first encounter order. A rim takes precedence
 * over its band and a later hold supplies the level where two bands meet.
 *
 * @reference Ericson, Real-Time Collision Detection (2005), section 5.1.2.
 *   Project each point on the segment and clamp to its finite extent.
 */
export function heldGarmentParticles(
  cut: Pick<IAutoMovieGarmentCut, "holds" | "pattern">,
  topology: IAutoMovieGarmentTopology,
): readonly {
  readonly particle: number;
  readonly below: number;
  readonly hold: IAutoMovieGarmentCut.IHold;
}[] {
  const offsets: Map<number, readonly [below: number, hold: IAutoMovieGarmentCut.IHold]> = new Map();
  for (const hold of cut.holds) {
    const { opening, depth } = hold;
    if (depth !== undefined)
      for (const { id, edges, openings = [] } of cut.pattern.panels) {
        const runs = [...edges, ...openings.flatMap(({ lips }) => lips)].flatMap(
          (edge) =>
            edge.opening !== opening
              ? []
              : edge.points.slice(1).map((end, i) => ({
                  from: edge.points[i]!,
                  along: {
                    x: end.x - edge.points[i]!.x,
                    y: end.y - edge.points[i]!.y,
                  },
                })),
        );
        if (!runs.length) continue;
        for (const [i, point] of topology.flat.entries()) {
          if (topology.panels[i] !== id) continue;
          let below: number = Infinity;
          for (const { from, along } of runs)
            below = Math.min(below, measureOff(point, from, along));
          if (below <= depth)
            offsets.set(topology.particles[i]!, [below, hold]);
        }
      }
    for (const { particles, names } of topology.rims)
      for (const [i, name] of names.entries())
        if (name === opening) {
          offsets.set(particles[i]!, [0, hold]);
          offsets.set(particles[(i + 1) % particles.length]!, [0, hold]);
        }
  }
  return Array.from(offsets, ([particle, [below, hold]]) => ({
    particle,
    below,
    hold,
  }));

  function measureOff(
    point: IAutoMovieVector2,
    from: IAutoMovieVector2,
    along: IAutoMovieVector2,
  ): number {
    const x: number = point.x - from.x;
    const y: number = point.y - from.y;
    const share: number = segmentShare(
      x * along.x + y * along.y,
      along.x * along.x + along.y * along.y,
    );
    return hypotBinary64(x - share * along.x, y - share * along.y);
  }
}
