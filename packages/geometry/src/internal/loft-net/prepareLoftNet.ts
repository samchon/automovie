import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftMesh } from "../loft-solid/ILoftMesh";
import type { ILoftChart } from "./ILoftChart";
import type { ILoftNet } from "./ILoftNet";
import type { ILoftPlace } from "./ILoftPlace";
import { crossLoftCharts } from "./crossLoftCharts";
import { placeOnLoft } from "./placeOnLoft";
import { walkOnLoft } from "./walkOnLoft";

/**
 * Write the mesh of a driving part that enters another one as places on both, so that
 * the same triangles can be carried to other sizes of them.
 *
 * On the driving part a vertex follows the crossing by the share of its way from the
 * rest. On the other part it follows the closest crossing by its distance to it.
 *
 * @returns Null where a turn of the driving part does not enter the other one.
 */
export function prepareLoftNet({ mesh, driving, other, enters, rest, turns, reach }: {
  readonly mesh: ILoftMesh;
  /** Parts of the mesh, with the driving one first. */
  readonly driving: ILoftChart;
  readonly other: ILoftChart;
  /** A place near the crossing on both parts. */
  readonly enters: Omit<ILoftNet.ICrossing, "turn">;
  readonly rest: number;
  /** Places on the crossing. */
  readonly turns: number;
  /** Greatest distance between both skins at which they shape each other. */
  readonly reach: number;
}): ILoftNet | null {
  const curve: ILoftNet.ICrossing[] | null = crossLoftCharts({
    driving, other, rest,
    before: Array.from({ length: turns }, (_, k) => ({ ...enters, turn: k / turns })),
  });
  if (!curve) return null;
  const ring: ILoftPlace["at"][] = curve.map(({ other: { station, turn } }) => placeOnLoft(other, station, turn).at);
  const { positions, indices, owners, charts } = mesh;
  const places = Array.from(owners, (owner, id): { place: ILoftPlace; across: ILoftPlace } => {
    const point = [positions[3 * id]!, positions[3 * id + 1]!, positions[3 * id + 2]!] as const;
    const [own, beside]: [ILoftChart, ILoftChart] = owner === 0 ? [driving, other] : [other, driving];
    const cell: number = placeOnLoft(own, charts[2 * id]!, charts[2 * id + 1]!).cell;
    const near = curve[nearestOf(ring, point)]!;
    const from = owner === 0 ? near.other : near;
    return {
      place: walkOnLoft(own, cell, ...point),
      across: walkOnLoft(beside, placeOnLoft(beside, from.station, from.turn).cell, ...point),
    };
  });
  const away: number[] = places.map(({ place: { at } }, id) => {
    if (owners[id] === 0) return 0;
    const near = ring[nearestOf(ring, at)]!;
    return hypotBinary64(at[0] - near[0], at[1] - near[1], at[2] - near[2]);
  });
  const farthest: number = away.reduce((most, way) => Math.max(most, way), 0);
  return {
    indices, curve, rest,
    vertices: places.map(({ place, across }, id): ILoftNet.IVertex => {
      const { station, turn, distance: height } = place;
      const isDriving: boolean = owners[id] === 0;
      const along: number = isDriving ? turn * turns : nearestOf(ring, place.at);
      const { station: entry } = curve[Math.round(along) % turns]!;
      return {
        driving: isDriving, station, turn, height, along,
        follows: isDriving ? Math.min(1, Math.max(0, (station - rest) / (entry - rest))) : 1 - away[id]! / farthest,
        across: Math.abs(across.distance - height) < reach ? { station: across.station, turn: across.turn } : null,
      };
    }),
  };
}

function nearestOf(ring: readonly ILoftPlace["at"][], [x, y, z]: readonly [number, number, number]): number {
  let nearest: number = 0;
  let least: number = Infinity;
  ring.forEach(([a, b, c], k) => {
    const far: number = (a - x) * (a - x) + (b - y) * (b - y) + (c - z) * (c - z);
    if (far < least) [least, nearest] = [far, k];
  });
  return nearest;
}
