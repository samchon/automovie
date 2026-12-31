import type { ILoftChart } from "./ILoftChart";
import { findLoftInterval } from "./findLoftInterval";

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
