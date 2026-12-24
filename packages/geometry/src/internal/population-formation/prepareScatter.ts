import type {
  IAutoMoviePopulationLayoutScatter,
  IAutoMovieVector3,
} from "@automovie/interface";

import { mixSeed } from "../numeric-seeds/seedMixing/mixSeed";
import { seededValue } from "../numeric-seeds/seedMixing/seededValue";
import { POISSON_CANDIDATES } from "../poisson-disk/POISSON_CANDIDATES";
import * as V from "../vectors/vector3";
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
): {
  at(slot: number): IAutoMovieVector3;

  /** How many of the first members stand nearer to an earlier one than asked. */
  crowded(count: number): number;
} | null {
  const place = strewPlace(layout.over);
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
  const points: IAutoMovieVector3[] = [];
  const near: number[] = [];
  // Cells of that distance, so those about a point hold all that are too near.
  const cells: Map<string, IAutoMovieVector3[]> = new Map();
  function cell(value: number): number {
    return Math.floor(value / least);
  }
  function gap(point: IAutoMovieVector3): number {
    let nearest: number = least;
    for (let x: number = cell(point.x) - 1; x <= cell(point.x) + 1; ++x)
      for (let y: number = cell(point.y) - 1; y <= cell(point.y) + 1; ++y)
        for (let z: number = cell(point.z) - 1; z <= cell(point.z) + 1; ++z)
          for (const other of cells.get(`${x},${y},${z}`) ?? [])
            nearest = Math.min(nearest, V.distance(point, other));
    return nearest;
  }
  function reach(count: number): void {
    while (points.length < count) {
      const slot: number = points.length;
      let best: IAutoMovieVector3 = draw(slot, 0);
      let room: number = gap(best);
      for (
        let trial: number = 1;
        room < least && trial < POISSON_CANDIDATES;
        ++trial
      ) {
        const other: IAutoMovieVector3 = draw(slot, trial);
        const free: number = gap(other);
        if (free > room) [best, room] = [other, free];
      }
      if (room < least) near.push(slot);
      points.push(best);
      const key: string = `${cell(best.x)},${cell(best.y)},${cell(best.z)}`;
      const held: IAutoMovieVector3[] | undefined = cells.get(key);
      if (held === undefined) cells.set(key, [best]);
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
