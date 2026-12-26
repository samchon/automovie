import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILoftComposition } from "../loft-solid/ILoftComposition";
import { blendLoftReadings } from "../loft-solid/blendLoftReadings";
import type { ILoftChart } from "./ILoftChart";
import type { ILoftNet } from "./ILoftNet";
import type { ILoftPlace } from "./ILoftPlace";
import { crossLoftCharts } from "./crossLoftCharts";
import { placeOnLoft } from "./placeOnLoft";
import { walkOnLoft } from "./walkOnLoft";

/** Steps that bring a vertex onto the joined skin. A blend is steeper or flatter than a distance by a part only, so each leaves a part of the way. */
const STEPS: number = 4;

/**
 * Carry a net over the same two parts at other sizes and places.
 *
 * The crossing is found anew at its stored turns. A vertex follows it by its stored
 * share, stands on its part again, and lands on the skin that joins both parts. The
 * triangles stay, and no triangle of a part is searched from the whole of it.
 *
 * @returns Null where the crossing leaves the range in which no face turns over.
 */
export function carryLoftNet({ net, driving, other, radius }: {
  readonly net: ILoftNet;
  readonly driving: ILoftChart;
  readonly other: ILoftChart;
  /** Width of the join. */
  readonly radius: number;
}): { readonly positions: Float64Array; readonly normals: Float64Array } | null {
  const { curve, vertices, rest } = net;
  const crossed: ILoftNet.ICrossing[] | null = crossLoftCharts({ driving, other, before: curve, rest });
  if (!crossed) return null;
  /** Way of each crossing over the other part. */
  const ways: [number, number, number][] = crossed.map(({ other: next }, k) => {
    const to = placeOnLoft(other, next.station, next.turn).at;
    const from = placeOnLoft(other, curve[k]!.other.station, curve[k]!.other.turn).at;
    return [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  });
  const positions: Float64Array = new Float64Array(3 * vertices.length);
  const normals: Float64Array = new Float64Array(3 * vertices.length);
  vertices.forEach((vertex, id) => {
    const { station, turn, height, along, follows, across } = vertex;
    const k: number = Math.floor(along) % curve.length;
    const next: number = (k + 1) % curve.length;
    const share: number = along - Math.floor(along);
    let own: ILoftPlace;
    if (vertex.driving) {
      const shift = (i: number): number => crossed[i]!.station - curve[i]!.station;
      own = placeOnLoft(driving, station + follows * ((1 - share) * shift(k) + share * shift(next)), turn);
    } else {
      const from: ILoftPlace = placeOnLoft(other, station, turn);
      const [a, b]: [[number, number, number], [number, number, number]] = [ways[k]!, ways[next]!];
      const moved = from.at.map((v, i) =>
        v + follows * ((1 - share) * a[i]! + share * b[i]!)) as [number, number, number];
      own = walkOnLoft(other, from.cell, ...moved);
    }
    let point: [number, number, number] =
      own.at.map((v, a) => v + height * own.normal[a]!) as [number, number, number];
    const [mine, theirs]: [ILoftChart, ILoftChart] = vertex.driving ? [driving, other] : [other, driving];
    let cell: number = own.cell;
    let beside: number | null = across && placeOnLoft(theirs, across.station, across.turn).cell;
    for (let step: number = 0; step < STEPS; ++step) {
      const here: ILoftPlace = walkOnLoft(mine, cell, ...point);
      ({ cell } = here);
      let reading: ILoftComposition.IReading = readingOf(mine, here);
      if (beside !== null) {
        const there: ILoftPlace = walkOnLoft(theirs, beside, ...point);
        beside = there.cell;
        reading = blendLoftReadings(reading, readingOf(theirs, there), radius);
      }
      const slope: [number, number, number] = [0, 0, 0];
      for (const { weight, reading: { normal } } of reading.parts)
        for (let a: number = 0; a < 3; ++a) slope[a]! += weight * normal[a]!;
      const size: number = hypotBinary64(...slope) || 1;
      point = point.map((v, a) => v - reading.distance * slope[a]! / size) as [number, number, number];
      for (let a: number = 0; a < 3; ++a) normals[3 * id + a] = slope[a]! / size;
      if (Math.abs(reading.distance) < LANDED * mine.solid.detail) break;
    }
    positions.set(point, 3 * id);
  });
  return { positions, normals };
}

/** Share of a detail within which a vertex lies on the skin. */
const LANDED: number = 0.01;

function readingOf({ solid }: ILoftChart, place: ILoftPlace): ILoftComposition.IReading {
  return {
    distance: place.distance, hold: 1, fold: 0,
    parts: [{ part: { type: "part", name: "", solid, frame: null, root: 0 }, weight: 1, reading: place }],
  };
}
