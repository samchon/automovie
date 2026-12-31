import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { logBinary64 } from "../binary64/binary64Operations/logBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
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
        const prev: IAutoMovieVector3 = previous[i]!;
        ahead[i] =
          prev === p
            ? p
            : {
                x: p.x + (p.x - prev.x) * momentum,
                y: p.y + (p.y - prev.y) * momentum,
                z: p.z + (p.z - prev.z) * momentum,
              };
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
      for (let i: number = 0; i < total; ++i) {
        const prev: IAutoMovieVector3 = previous[i]!;
        const cur: IAutoMovieVector3 = points[i]!;
        if (prev === cur) continue;
        const dx: number = cur.x - prev.x;
        const dy: number = cur.y - prev.y;
        const dz: number = cur.z - prev.z;
        const sq: number = dx * dx + dy * dy + dz * dz;
        const d: number =
          sq > 1e-260 && sq < 1e300 ? Math.sqrt(sq) : hypotBinary64(dx, dy, dz);
        if (d > moved) moved = d;
      }
      drift = moved / (1 - share);
    }
    let depth: number = Infinity;
    let corrected: boolean = false;
    for (let round: number = 0; round < rounds && depth > still; ++round) {
      corrected = false;
      depth = 0;
      for (let i: number = 0; i < links; ++i) depth = Math.max(depth, push(i));
    }
    // A later correction can move a bar already visited. Measure the
    // final centres and normals together without moving either endpoint.
    if (corrected) {
      depth = 0;
      for (let i: number = 0; i < links; ++i) depth = Math.max(depth, push(i, undefined, true));
    }
    return {
      points,
      touches,
      depth: depth > still ? depth : 0,
      drift: drift > still ? drift : 0,
    };

    function pull(i: number, ahead: readonly IAutoMovieVector3[]): void {
      const at: IAutoMovieVector3 = points[i]!;
      const prevIdx: number = i === 0 ? total - 1 : i - 1;
      const nextIdx: number = i === total - 1 ? 0 : i + 1;
      const a: IAutoMovieVector3 = ahead[prevIdx]!;
      const b: IAutoMovieVector3 = ahead[nextIdx]!;
      const p: IAutoMovieVector3 = ahead[i]!;
      const wx: number = (a.x + b.x + 2 * p.x) / 4 - at.x;
      const wy: number = (a.y + b.y + 2 * p.y) / 4 - at.y;
      const wz: number = (a.z + b.z + 2 * p.z) / 4 - at.z;
      const sq: number = wx * wx + wy * wy + wz * wz;
      if (sq === 0) return;
      const step: number =
        sq > 1e-260 && sq < 1e300 ? Math.sqrt(sq) : hypotBinary64(wx, wy, wz);
      let room: number = step;
      if (step > STEP * radius) {
        const limit: number = step + radius;
        const prevA: IAutoMovieVector3 = previous[prevIdx]!;
        const prevB: IAutoMovieVector3 = previous[nextIdx]!;
        const check = (gap: number): void => {
          const allow: number = STEP * radius + Math.max(0, gap - radius);
          if (allow < room) room = allow;
        };
        around.meet(() => at, () => prevA, limit, check);
        around.meet(() => at, () => prevB, limit, check);
      }
      const ratio: number = room / step;
      points[i] = {
        x: at.x + wx * ratio,
        y: at.y + wy * ratio,
        z: at.z + wz * ratio,
      };
    }

    /** Move a bar out of every part. Answers how deep it was. */
    function push(i: number, trial?: readonly IAutoMovieVector3[], fixed: boolean = false): number {
      const next: number = i === total - 1 ? 0 : i + 1;
      const source: readonly IAutoMovieVector3[] = trial ?? points;
      let deepest: number = 0;
      let nearest: number = Infinity;
      touches[i] = null;
      const freeFirst: boolean = closed || i > 0;
      const freeSecond: boolean = closed || next < total - 1;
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
          const pen: number = radius - gap;
          if (pen > deepest) deepest = pen;
          if (fixed) return;
          const s0: IAutoMovieVector3 = source[i]!;
          const s1: IAutoMovieVector3 = source[next]!;
          const wx: number = s1.x - s0.x;
          const wy: number = s1.y - s0.y;
          const wz: number = s1.z - s0.z;
          const square: number = wx * wx + wy * wy + wz * wz;
          let along: number = 0.5;
          if (square !== 0) {
            const raw: number =
              ((at.x - s0.x) * wx + (at.y - s0.y) * wy + (at.z - s0.z) * wz) /
              square;
            along = raw <= 0 ? 0 : raw >= 1 ? 1 : raw;
          }
          const first: number = freeFirst ? 1 - along : 0;
          const second: number = freeSecond ? along : 0;
          const weight: number = first * first + second * second;
          if (weight === 0) return;
          corrected = true;
          const move: number = pen / (trial ? 2 * weight : weight);
          if (first !== 0) {
            const p0: IAutoMovieVector3 = points[i]!;
            const m0: number = move * first;
            points[i] = {
              x: p0.x + out.x * m0,
              y: p0.y + out.y * m0,
              z: p0.z + out.z * m0,
            };
          }
          if (second !== 0) {
            const p1: IAutoMovieVector3 = points[next]!;
            const m1: number = move * second;
            points[next] = {
              x: p1.x + out.x * m1,
              y: p1.y + out.y * m1,
              z: p1.z + out.z * m1,
            };
          }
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
