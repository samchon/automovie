import type { ILoftChart } from "./ILoftChart";
import type { ILoftNet } from "./ILoftNet";
import type { ILoftPlace } from "./ILoftPlace";
import { placeOnLoft } from "./placeOnLoft";
import { walkOnLoft } from "./walkOnLoft";

/** Share of a cell to which a crossing is found. ESTIMATE: a hundredth is the least that a landed vertex shows. */
const CROSSED: number = 0.01;

/** Most halvings. Each leaves half of a row of cells at most. */
const HALVINGS: number = 24;

/**
 * Find where a driving part enters another one, for each of its turns.
 *
 * Every place keeps its turn and moves along the driving part alone, from the station
 * where it lay before to the first one with the other skin between two rings.
 *
 * @reference [Ruh and Hwang 2026](https://arxiv.org/abs/2612.11967): one coordinate of a moving crossing is held and the other bisected
 * @returns Null where a turn does not enter between the rest and the far end of the part.
 */
export function crossLoftCharts({ driving, other, before, rest }: {
  readonly driving: ILoftChart;
  readonly other: ILoftChart;
  readonly before: readonly ILoftNet.ICrossing[];
  /** Station on the outer side at which the part is still free. */
  readonly rest: number;
}): ILoftNet.ICrossing[] | null {
  const result: ILoftNet.ICrossing[] = [];
  const { stations } = driving;
  const [first, last]: [number, number] = [stations[0]!, stations[stations.length - 1]!];
  for (const { turn, station, other: across } of before) {
    let cell: number = placeOnLoft(other, across.station, across.turn).cell;
    let here: ILoftPlace | null = null;
    const above = (at: number): number => {
      const { at: [x, y, z] } = placeOnLoft(driving, at, turn);
      here = walkOnLoft(other, cell, x, y, z);
      ({ cell } = here);
      return here.distance;
    };
    const inward: number = Math.sign(station - rest);
    const step: number = (last - first) / (stations.length - 1);
    let free: number = station;
    let sunk: number = station;
    let height: number = above(station);
    let depth: number = height;
    if (height >= 0)
      while (depth >= 0) {
        [free, height] = [sunk, depth];
        sunk += inward * step;
        if (sunk < first || sunk > last) return null;
        depth = above(sunk);
      }
    else
      while (height < 0) {
        [sunk, depth] = [free, height];
        free -= inward * step;
        if ((free - rest) * inward <= 0) return null;
        height = above(free);
      }
    let at: number = station;
    for (let i: number = 0; i < HALVINGS; ++i) {
      // The chord first, and the middle where it leaves one end standing.
      const share: number = i % 3 === 2 ? 0.5 : height / (height - depth);
      at = free + share * (sunk - free);
      const reading: number = above(at);
      if (Math.abs(reading) < CROSSED * driving.solid.detail) break;
      if (reading >= 0) [free, height] = [at, reading];
      else [sunk, depth] = [at, reading];
    }
    const found: ILoftPlace = here!;
    result.push({ turn, station: at, other: { station: found.station, turn: found.turn } });
  }
  return result;
}
