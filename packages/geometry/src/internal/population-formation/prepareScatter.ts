import type {
  IAutoMoviePopulationLayoutScatter,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ceilLog2Binary64 } from "../binary64/binary64Operations/ceilLog2Binary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { mixSeed } from "../numeric-seeds/seedMixing/mixSeed";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { POISSON_CANDIDATES } from "../poisson-disk/POISSON_CANDIDATES";
import { compareScatterGaps } from "./compareScatterGaps";
import { strewPlace } from "./strewPlace";

/**
 * Prepare the places of a scatter, or null for a region without extent.
 *
 * Members that keep a distance are placed in the order of their slots. Each tries
 * places until one keeps it, or takes the one farthest from the others: Mitchell
 * 1991, "Spectrally optimal sampling for distribution ray tracing", SIGGRAPH.
 */
export function prepareScatter(
  layout: IAutoMoviePopulationLayoutScatter,
  seed: number,
  preparedPlace?:
    | ((draw: (salt: number) => number) => IAutoMovieVector3)
    | null,
): {
  at(slot: number): IAutoMovieVector3;

  /** How many of the first members stand nearer to an earlier one than asked. */
  crowded(count: number): number;
} | null {
  const place =
    preparedPlace !== undefined ? preparedPlace : strewPlace(layout.over);
  if (place === null) return null;
  const own: number =
    layout.seed === undefined ? seed : mixSeed(seed, layout.seed);
  function draw(slot: number, trial: number): IAutoMovieVector3 {
    return place!((salt): number =>
      trial === 0
        ? seededValue(own, slot, salt)
        : seededValue(own, slot, salt, trial),
    );
  }
  const { apart } = layout;
  if (apart === undefined)
    return { at: (slot) => draw(slot, 0), crowded: (): number => 0 };

  const least: number = apart;
  const least2: number = least * least;
  // Binary cells at least as wide as the required gap put every closer
  // point in the same or an adjacent cell. A wider-than-finite cell
  // collapses the index without losing a candidate.
  const exponent: number = ceilLog2Binary64(least);
  const width: number = exponent > 1023 ? Infinity : powerOfTwo(Math.max(-1022, exponent));
  function cell(value: number): number {
    const scaled: number = value / width;
    return scaled === 0 && value < 0 ? -1 : Math.floor(scaled);
  }
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const limit: IAutoMovieVector3 = { x: least, y: 0, z: 0 };
  interface IGap {
    nearest: IAutoMovieVector3;
    squared: number;
  }
  const points: IAutoMovieVector3[] = [];
  const near: number[] = [];
  // Nested numeric cell maps avoid 27 template-string allocations per trial while staying exact for all integer cells.
  const cells: Map<number, Map<number, Map<number, IAutoMovieVector3[]>>> =
    new Map();
  function gap(point: IAutoMovieVector3): IGap | null {
    const px: number = point.x;
    const py: number = point.y;
    const pz: number = point.z;
    const cx: number = cell(px);
    const cy: number = cell(py);
    const cz: number = cell(pz);
    let nearest: IAutoMovieVector3 | undefined;
    let nearest2: number = least2;
    // Increment small offsets even when a cell ordinal exceeds 2^53.
    for (let ox: number = -1; ox <= 1; ++ox) {
      const x: number = cx + ox;
      if (ox !== 0 && x === cx) continue;
      const yMap = cells.get(x);
      if (yMap === undefined) continue;
      for (let oy: number = -1; oy <= 1; ++oy) {
        const y: number = cy + oy;
        if (oy !== 0 && y === cy) continue;
        const zMap = yMap.get(y);
        if (zMap === undefined) continue;
        for (let oz: number = -1; oz <= 1; ++oz) {
          const z: number = cz + oz;
          if (oz !== 0 && z === cz) continue;
          const bucket = zMap.get(z);
          if (bucket === undefined) continue;
          for (let i: number = 0; i < bucket.length; ++i) {
            const other: IAutoMovieVector3 = bucket[i]!;
            const dx: number = px - other.x;
            const dy: number = py - other.y;
            const dz: number = pz - other.z;
            const d2: number = dx * dx + dy * dy + dz * dz;
            if (compareScatterGaps(
              point, other, d2,
              nearest === undefined ? origin : point, nearest ?? limit, nearest2,
            ) < 0) {
              nearest = other;
              nearest2 = d2;
            }
          }
        }
      }
    }
    return nearest === undefined ? null : { nearest, squared: nearest2 };
  }
  function reach(count: number): void {
    while (points.length < count) {
      const slot: number = points.length;
      let best: IAutoMovieVector3 = draw(slot, 0);
      let room: IGap | null = gap(best);
      for (
        let trial: number = 1;
        room !== null && trial < POISSON_CANDIDATES;
        ++trial
      ) {
        const other: IAutoMovieVector3 = draw(slot, trial);
        const free: IGap | null = gap(other);
        if (free === null || compareScatterGaps(
          other, free.nearest, free.squared, best, room.nearest, room.squared,
        ) > 0) {
          best = other;
          room = free;
        }
      }
      if (room !== null) near.push(slot);
      points.push(best);
      const cx: number = cell(best.x);
      const cy: number = cell(best.y);
      const cz: number = cell(best.z);
      let yMap = cells.get(cx);
      if (yMap === undefined) {
        yMap = new Map();
        cells.set(cx, yMap);
      }
      let zMap = yMap.get(cy);
      if (zMap === undefined) {
        zMap = new Map();
        yMap.set(cy, zMap);
      }
      const held: IAutoMovieVector3[] | undefined = zMap.get(cz);
      if (held === undefined) zMap.set(cz, [best]);
      else held.push(best);
    }
  }
  return {
    at: (slot): IAutoMovieVector3 => {
      reach(slot + 1);
      return { ...points[slot]! };
    },
    crowded: (count): number => {
      reach(count);
      if (count === points.length) return near.length;
      let low: number = 0;
      let high: number = near.length;
      while (low < high) {
        const mid: number = low + Math.floor((high - low) / 2);
        if (near[mid]! < count) low = mid + 1;
        else high = mid;
      }
      return low;
    },
  };
}
