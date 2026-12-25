import type { IAutoMovieVector3 } from "@automovie/interface";

import { logBinary64 } from "../binary64/binary64Operations/logBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { addScaled, distance, dot, length, subtract } from "../vectors/vector3";
import type { ITautString } from "./ITautString";
import type { IWrapSurroundings } from "./IWrapSurroundings";
import { evenPoints } from "./evenPoints";
import { runLength } from "./runLength";

/**
 * Draw a string tight round parts from a way that lies outside them.
 *
 * The sum of the squared bars is least where the string is as short as it can be near its way
 * and all bars are equal. Each round draws every point toward the middle of its neighbours by
 * successive over-relaxation (Young 1954, with the factor for a chain) and then moves every bar out of the
 * parts by the least shift of its two ends, the projection of position based dynamics (Müller
 * et al. 2007). Where it comes to rest the pull of the neighbours is balanced by what the parts push
 * back, so it leaves a part wherever that is hollow.
 *
 * @param radius Metres that the centre line keeps from the parts.
 * @param tolerance Metres to which the string is found.
 */
export function tautString(
  start: readonly IAutoMovieVector3[], closed: boolean, bars: number,
  around: IWrapSurroundings, radius: number, tolerance: number,
): ITautString {
  let found: ITautString = { points: start, touches: [], depth: 0, drift: 0 };
  for (
    let count: number = Math.min(bars, COARSE);;
    count = Math.min(bars, 2 * count)
  ) {
    found = settle(evenPoints(found.points, closed, count));
    if (count === bars) return found;
  }

  function settle(points: IAutoMovieVector3[]): ITautString {
    const total: number = points.length;
    const links: number = closed ? total : total - 1;
    const touches: (IAutoMovieVector3 | null)[] = new Array<IAutoMovieVector3 | null>(links).fill(
      null,
    );
    const factor: number = 2 /
      (1 +
      sinBinary64(((closed ? 2 : 1) * Math.PI) / links));
    /** What a round leaves of an error. */
    const share: number = Math.max(0.5, factor - 1);
    const size: number = Math.max(tolerance, runLength(points, closed));
    // Four times the rounds without a part, since a bar that meets or leaves one starts anew.
    const rounds: number = 4 *
      Math.ceil(1 + logBinary64(tolerance / size) / logBinary64(share));
    let drift: number = Infinity;
    for (let round: number = 0; round < rounds && drift > tolerance; ++round) {
      const before: readonly IAutoMovieVector3[] = [...points];
      for (
        let i: number = closed ? 0 : 1;
        i < (closed ? total : total - 1);
        ++i
      )
        pull(i);
      for (let i: number = 0; i < links; ++i) push(i);
      let moved: number = 0;
      for (let i: number = 0; i < total; ++i)
        moved = Math.max(moved, distance(before[i]!, points[i]!));
      drift = moved / (1 - share);
    }
    let depth: number = Infinity;
    for (let round: number = 0; round < rounds && depth > tolerance; ++round) {
      depth = 0;
      for (let i: number = 0; i < links; ++i) depth = Math.max(depth, push(i));
    }
    return {
      points,
      touches,
      depth: depth > tolerance ? depth : 0,
      drift: drift > tolerance ? drift : 0,
    };

    function pull(i: number): void {
      const at: IAutoMovieVector3 = points[i]!;
      const a: IAutoMovieVector3 = points[(i + total - 1) % total]!;
      const b: IAutoMovieVector3 = points[(i + 1) % total]!;
      const way: IAutoMovieVector3 = {
        x: factor * ((a.x + b.x) / 2 - at.x),
        y: factor * ((a.y + b.y) / 2 - at.y),
        z: factor * ((a.z + b.z) / 2 - at.z),
      };
      const step: number = length(way);
      let room: number = step;
      if (step > STEP * radius) for (const end of [a, b])
        around.meet(() => at, () => end, step + radius, (gap) => {
          room = Math.min(room, STEP * radius + Math.max(0, gap - radius));
        });
      points[i] = step === 0 ? at : addScaled(at, way, room / step);
    }

    /** Move a bar out of every part. Answers how deep it was. */
    function push(i: number): number {
      const next: number = (i + 1) % total;
      let deepest: number = 0;
      let nearest: number = Infinity;
      touches[i] = null;
      around.meet(
        () => points[i]!,
        () => points[next]!,
        radius + tolerance,
        (gap, out, at) => {
          if (gap < nearest) {
            nearest = gap;
            touches[i] = out;
          }
          if (gap >= radius) return;
          deepest = Math.max(deepest, radius - gap);
          const way: IAutoMovieVector3 = subtract(points[next]!, points[i]!);
          const square: number = dot(way, way);
          const along: number = square === 0
            ? 0.5
            : Math.min(
                1,
                Math.max(0, dot(subtract(at, points[i]!), way) / square),
              );
          const first: number = closed || i > 0 ? 1 - along : 0;
          const second: number = closed || next < total - 1 ? along : 0;
          const weight: number = first * first + second * second;
          if (weight === 0) return;
          points[i] = addScaled(points[i]!, out, ((radius - gap) * first) / weight);
          points[next] = addScaled(points[next]!, out, ((radius - gap) * second) / weight);
        },
      );
      return deepest;
    }
  }
}

/** Bars of the first and coarsest string. Each next one has twice as many. */
const COARSE: number = 16;

/** Share of the clear distance round the string that a point may go at once, so that it never passes through a part. */
const STEP: number = 0.9;
