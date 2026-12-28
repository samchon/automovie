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
 * and all bars are equal. Each round takes a projected accelerated gradient step (Nesterov 1983)
 * from one shared set of positions, so a point never follows its neighbour into a part before
 * that neighbour is pushed back. The projection moves every bar out of the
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
    const points: IAutoMovieVector3[] = evenPoints(found.points, closed, count);
    // A coarse string only starts the next one. So many bars lie off a full turn by this much anyway,
    // which is what n equal bars round a circle of that length do, and nearer it need not come to rest.
    const run: number = runLength(points, closed);
    const off: number = (Math.PI * run) / (4 * count * count);
    found =
      settle(points, run, count === bars ? tolerance : Math.max(tolerance, off));
    if (count === bars) return found;
  }

  function settle(
    points: IAutoMovieVector3[],
    run: number,
    still: number,
  ): ITautString {
    const total: number = points.length;
    const links: number = closed ? total : total - 1;
    const touches: (IAutoMovieVector3 | null)[] = new Array<IAutoMovieVector3 | null>(links).fill(
      null,
    );
    // Eigenvalues of the chain Laplacian are 4 sin²(kπ/(2 links)), with
    // double angles on a loop. Its largest is at most 4, hence the 1/4 step.
    const rate: number = sinBinary64(
      ((closed ? 2 : 1) * Math.PI) / (2 * links),
    );
    const momentum: number = (1 - rate) / (1 + rate);
    /** What a round leaves of an error. */
    const share: number = Math.max(0.5, 1 - rate);
    const size: number = Math.max(still, run);
    // Four times the rounds without a part, since a bar that meets or leaves one starts anew.
    const rounds: number = 4 *
      Math.ceil(1 + logBinary64(still / size) / logBinary64(share));
    let drift: number = Infinity;
    // Where the round starts and where the last one did, which take turns in two lists.
    let before: IAutoMovieVector3[] = [...points];
    let previous: IAutoMovieVector3[] = [...points];
    const ahead: IAutoMovieVector3[] = [...points];
    const trial: IAutoMovieVector3[] = [...points];
    for (let round: number = 0; round < rounds && drift > still; ++round) {
      for (let i: number = 0; i < total; ++i) {
        const p: IAutoMovieVector3 = points[i]!;
        before[i] = p;
        ahead[i] = addScaled(p, subtract(p, previous[i]!), momentum);
      }
      [previous, before] = [before, previous];
      for (
        let i: number = closed ? 0 : 1;
        i < (closed ? total : total - 1);
        ++i
      )
        pull(i, ahead);
      // Both incident bars must see the same trial point. Average their
      // projections so labelling a loop from a different end cannot drive it.
      for (let i: number = 0; i < total; ++i) trial[i] = points[i]!;
      for (let i: number = 0; i < links; ++i) push(i, trial);
      let moved: number = 0;
      for (let i: number = 0; i < total; ++i)
        moved = Math.max(moved, distance(previous[i]!, points[i]!));
      drift = moved / (1 - share);
    }
    let depth: number = Infinity;
    for (let round: number = 0; round < rounds && depth > still; ++round) {
      depth = 0;
      for (let i: number = 0; i < links; ++i) depth = Math.max(depth, push(i));
    }
    return {
      points,
      touches,
      depth: depth > still ? depth : 0,
      drift: drift > still ? drift : 0,
    };

    function pull(i: number, ahead: readonly IAutoMovieVector3[]): void {
      const at: IAutoMovieVector3 = points[i]!;
      const a: IAutoMovieVector3 = ahead[(i + total - 1) % total]!;
      const b: IAutoMovieVector3 = ahead[(i + 1) % total]!;
      const p: IAutoMovieVector3 = ahead[i]!;
      const way: IAutoMovieVector3 = {
        x: (a.x + b.x + 2 * p.x) / 4 - at.x,
        y: (a.y + b.y + 2 * p.y) / 4 - at.y,
        z: (a.z + b.z + 2 * p.z) / 4 - at.z,
      };
      const step: number = length(way);
      let room: number = step;
      if (step > STEP * radius) for (
        const end of
        [previous[(i + total - 1) % total]!, previous[(i + 1) % total]!]
      )
        around.meet(() => at, () => end, step + radius, (gap) => {
          room = Math.min(room, STEP * radius + Math.max(0, gap - radius));
        });
      points[i] = step === 0 ? at : addScaled(at, way, room / step);
    }

    /** Move a bar out of every part. Answers how deep it was. */
    function push(i: number, trial?: readonly IAutoMovieVector3[]): number {
      const next: number = (i + 1) % total;
      const source: readonly IAutoMovieVector3[] = trial ?? points;
      let deepest: number = 0;
      let nearest: number = Infinity;
      touches[i] = null;
      around.meet(
        () => source[i]!,
        () => source[next]!,
        radius + tolerance,
        (gap, out, at) => {
          if (gap < nearest) {
            nearest = gap;
            touches[i] = out;
          }
          if (gap >= radius) return;
          deepest = Math.max(deepest, radius - gap);
          const way: IAutoMovieVector3 = subtract(source[next]!, source[i]!);
          const square: number = dot(way, way);
          const along: number = square === 0
            ? 0.5
            : Math.min(
                1,
                Math.max(0, dot(subtract(at, source[i]!), way) / square),
              );
          const first: number = closed || i > 0 ? 1 - along : 0;
          const second: number = closed || next < total - 1 ? along : 0;
          const weight: number = first * first + second * second;
          if (weight === 0) return;
          const move: number = (radius - gap) / (trial ? 2 * weight : weight);
          points[i] = addScaled(points[i]!, out, move * first);
          points[next] = addScaled(points[next]!, out, move * second);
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
