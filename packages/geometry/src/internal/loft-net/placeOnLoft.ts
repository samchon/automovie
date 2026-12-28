import type { ILoftChart } from "./ILoftChart";
import type { ILoftPlace } from "./ILoftPlace";
import { findLoftInterval } from "./findLoftInterval";
import { standOnLoft } from "./standOnLoft";

/** Cell index of a loft at a sketch number along it and a share around it, without interpolating the surface. */
export function cellOnLoft(
  chart: ILoftChart,
  station: number,
  turn: number,
): number {
  const { solid: { period }, stations, turns, columns } = chart;
  const across: number = columns.length;
  const rows: number = stations.length - 1;
  const round: number = turn - Math.floor(turn);
  const along: number = period
    ? station - period * Math.floor(station / period)
    : Math.min(stations[rows]!, Math.max(stations[0]!, station));
  const row: number = findLoftInterval(stations, along);
  const column: number = findLoftInterval(turns, round);
  return row * across + column;
}

/**
 * The place of a loft at a sketch number along it and a share around it.
 *
 * Neither needs a search among the triangles. Places before the first and after the
 * last sketch stay at the tips, and a ring runs on from its last sketch to its first.
 */
export function placeOnLoft(
  chart: ILoftChart,
  station: number,
  turn: number,
): ILoftPlace {
  const { solid: { period }, stations, turns, columns, wide } = chart;
  const across: number = columns.length;
  const rows: number = stations.length - 1;
  const round: number = turn - Math.floor(turn);
  const along: number = period
    ? station - period * Math.floor(station / period)
    : Math.min(stations[rows]!, Math.max(stations[0]!, station));
  const row: number = findLoftInterval(stations, along);
  const column: number = findLoftInterval(turns, round);
  const p: number = (along -
    stations[row]!) /
    (stations[row +
    1]! -
    stations[row]!);
  const q: number = (round -
    turns[column]!) /
    (turns[column +
    1]! -
    turns[column]!);

  const tip: number = period ? 0 : 1;
  const rings: number = rows - tip;
  const left: number = columns[column]!;
  const right: number = (left + 1) % wide;
  const at = (ring: number, c: number): number => tip +
    (ring %
    rings) * wide +
    c;
  const cell: number = row * across + column;
  if (tip && row === 0)
    return standOnLoft(chart, cell, [0, at(0, left), at(0, right)], [1 - p, p * (1 - q), p * q]);
  if (tip && row === rows - 1)
    return standOnLoft(chart, cell, [1 + rings * wide, at(rings - 1, left), at(rings - 1, right)], [p, (1 - p) * (1 - q), (1 - p) * q]);
  const ring: number = row - tip;
  return q >= p
    ? standOnLoft(
        chart,
        cell,
        [at(ring, left), at(ring, right), at(ring + 1, right)],
        [1 - q, q - p, p],
      )
    : standOnLoft(
        chart,
        cell,
        [at(ring, left), at(ring + 1, right), at(ring + 1, left)],
        [1 - p, q, p - q],
      );
}
