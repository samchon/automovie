import { AutoMovieEngineLoftChain } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEventJoinRing,
  IAutoMovieLoftChain,
} from "@automovie/interface";

import { AutoMovieHumanEventJoinVector } from "./AutoMovieHumanEventJoinVector";
import { AutoMovieEngineEnvelope } from "@automovie/engine";

/**
 * The parent's ring at an event as the event join reads it: sampled densely by
 * phase with its length along the ring, the weight of each phase on the child's
 * arcs (fading to zero over {@link TAPER} mm before each pinch), and the nearest
 * point of the ring to any point.
 */
export namespace AutoMovieHumanEventJoinRing {
  /** Fade length before a pinch, mm. */
  export const TAPER: number = 6;

  /** Samples of the dense parent ring. */
  export const RING: number = 2048;

  /**
   * The parent's ring at an event and the weight of its phases on the child's
   * arcs.
   */
  export function parentRing(
    parent: IAutoMovieLoftChain,
    direction: "down" | "up",
    arcs: IAutoMovieHumanEventJoinRing.ParentRingArcs,
  ): IAutoMovieHumanEventJoinRing.IRing {
    const last: number = parent.layers.length - 1;
    const sp: number =
      direction === "down" ? parent.layers[0]!.y : parent.layers[last]!.y;
    const ring: AutoMovieVector3Tuple[] = AutoMovieEngineLoftChain.ring(
      parent,
      sp,
      Array.from(
        { length: RING },
        (_: unknown, i: number): number => (2 * Math.PI * i) / RING,
      ),
    );
    const length: number[] = [0];
    for (let i: number = 1; i <= RING; i++)
      length.push(
        length[i - 1]! +
          AutoMovieHumanEventJoinVector.norm(
            AutoMovieHumanEventJoinVector.sub(ring[i % RING]!, ring[i - 1]!),
          ),
      );
    function at(t: number): number {
      const u: number = ((((t / (2 * Math.PI)) % 1) + 1) % 1) * RING;
      const i: number = Math.floor(u);
      return length[i]! + (u - i) * (length[i + 1]! - length[i]!);
    }
    const perimeter: number = length[RING]!;
    const smooth = AutoMovieEngineEnvelope.prepareSmooth();
    const whole: boolean = arcs.some(
      ([a, b]: [number, number]): boolean => b - a >= 2 * Math.PI - 1e-9,
    );
    function weight(t: number): number {
      if (whole) return 1;
      let best: number = 0;
      for (const [a, b] of arcs) {
        const la: number = at(a);
        const span: number = (at(b) - la + perimeter) % perimeter;
        const offset: number = (at(t) - la + perimeter) % perimeter;
        if (offset > span) continue;
        const edge: number = Math.min(offset, span - offset);
        best = Math.max(best, smooth(edge / TAPER));
      }
      return best;
    }
    return { sp, points: ring, length, weight };
  }

  /**
   * Nearest point of a dense ring to p: its phase, the point on the closer
   * neighbouring segment, the distance, and the nearest sample's index. A
   * caller walking a ring in order passes the sample it found last as `guess`:
   * its distance bounds the scan from the first step, so the arc length bound
   * passes over almost every sample.
   */
  export function nearest(
    ring: IAutoMovieHumanEventJoinRing.IRing,
    p: AutoMovieVector3Tuple,
    guess?: number,
  ): IAutoMovieHumanEventJoinRing.NearestResult {
    const n: number = ring.points.length;
    let best: number = 0;
    let distance: number = Infinity;
    let bound: number = Infinity;
    if (guess !== undefined && guess >= 0 && guess < n) {
      const g: AutoMovieVector3Tuple = ring.points[guess]!;
      const square: number =
        (g[0] - p[0]) ** 2 + (g[1] - p[1]) ** 2 + (g[2] - p[2]) ** 2;
      best = guess;
      distance = Math.sqrt(square);
      bound = square * (1 + 1e-9);
    }
    for (let j: number = 0; j < n; ) {
      const q: AutoMovieVector3Tuple = ring.points[j]!;
      const x: number = q[0] - p[0];
      const y: number = q[1] - p[1];
      const z: number = q[2] - p[2];

      // Only a sample that can beat the best pays for the exact length.
      const square: number = x * x + y * y + z * z;
      if (square <= bound) {
        const d: number = Math.hypot(x, y, z);
        if (d < distance) {
          distance = d;
          best = j;
          bound = square * (1 + 1e-9);
        }
      }

      // A sample closes on p by no more than the ring's length to it, so those
      // too near along the ring to come within the bound are passed over.
      const reach: number =
        ring.length[j]! + Math.sqrt(square) - Math.sqrt(bound) - 1e-6;
      let low: number = j + 1;
      let high: number = n;
      while (low < high) {
        const middle: number = (low + high) >> 1;
        if (ring.length[middle]! < reach) low = middle + 1;
        else high = middle;
      }
      j = low;
    }
    // Refine on the two segments beside the nearest sample.
    let point: AutoMovieVector3Tuple = ring.points[best]!;
    for (const other of [(best + n - 1) % n, (best + 1) % n]) {
      const a: AutoMovieVector3Tuple = ring.points[best]!;
      const d: AutoMovieVector3Tuple = AutoMovieHumanEventJoinVector.sub(
        ring.points[other]!,
        a,
      );
      const u: number = Math.max(
        0,
        Math.min(
          1,
          AutoMovieHumanEventJoinVector.dot(
            AutoMovieHumanEventJoinVector.sub(p, a),
            d,
          ) / Math.max(1e-12, AutoMovieHumanEventJoinVector.dot(d, d)),
        ),
      );
      const q: AutoMovieVector3Tuple = AutoMovieHumanEventJoinVector.add(
        a,
        AutoMovieHumanEventJoinVector.scale(d, u),
      );
      const e: number = AutoMovieHumanEventJoinVector.norm(
        AutoMovieHumanEventJoinVector.sub(q, p),
      );
      if (e < distance) {
        distance = e;
        point = q;
      }
    }
    return [(2 * Math.PI * best) / n, point, distance, best];
  }
}
