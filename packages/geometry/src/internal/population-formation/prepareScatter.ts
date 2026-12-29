import type {
  IAutoMoviePopulationLayoutScatter,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mixSeed } from "../numeric-seeds/seedMixing/mixSeed";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { POISSON_CANDIDATES } from "../poisson-disk/POISSON_CANDIDATES";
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
  const invLeast: number = 1 / least;
  const points: IAutoMovieVector3[] = [];
  const near: number[] = [];
  // Nested numeric cell maps avoid 27 template-string allocations per trial while staying exact for all integer cells.
  const cells: Map<number, Map<number, Map<number, IAutoMovieVector3[]>>> =
    new Map();
  function gapSquared(point: IAutoMovieVector3): number {
    const px: number = point.x;
    const py: number = point.y;
    const pz: number = point.z;
    const cx: number = Math.floor(px * invLeast);
    const cy: number = Math.floor(py * invLeast);
    const cz: number = Math.floor(pz * invLeast);
    let nearest2: number = least2;
    for (let x: number = cx - 1; x <= cx + 1; ++x) {
      const yMap = cells.get(x);
      if (yMap === undefined) continue;
      for (let y: number = cy - 1; y <= cy + 1; ++y) {
        const zMap = yMap.get(y);
        if (zMap === undefined) continue;
        for (let z: number = cz - 1; z <= cz + 1; ++z) {
          const bucket = zMap.get(z);
          if (bucket === undefined) continue;
          for (let i: number = 0; i < bucket.length; ++i) {
            const other: IAutoMovieVector3 = bucket[i]!;
            const dx: number = px - other.x;
            const dy: number = py - other.y;
            const dz: number = pz - other.z;
            const d2: number = dx * dx + dy * dy + dz * dz;
            if (d2 < nearest2) nearest2 = d2;
          }
        }
      }
    }
    return nearest2;
  }
  function reach(count: number): void {
    while (points.length < count) {
      const slot: number = points.length;
      let best: IAutoMovieVector3 = draw(slot, 0);
      let room2: number = gapSquared(best);
      for (
        let trial: number = 1;
        room2 < least2 && trial < POISSON_CANDIDATES;
        ++trial
      ) {
        const other: IAutoMovieVector3 = draw(slot, trial);
        const free2: number = gapSquared(other);
        if (free2 > room2) {
          best = other;
          room2 = free2;
        }
      }
      if (room2 < least2) near.push(slot);
      points.push(best);
      const cx: number = Math.floor(best.x * invLeast);
      const cy: number = Math.floor(best.y * invLeast);
      const cz: number = Math.floor(best.z * invLeast);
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
      return near.filter((slot): boolean => slot < count).length;
    },
  };
}
