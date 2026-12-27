import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

import { stationOnHumanChart } from "../skin-rig/stationOnHumanChart";
import { HUMAN_LID_OWNERS } from "./HUMAN_LID_OWNERS";
import { HUMAN_LID_RING } from "./HUMAN_LID_RING";

/**
 * Read the back edges of drawn lids from corner to corner off their chart.
 *
 * The rim of the eyeball's hollow is another line: in the inner corner it runs
 * behind the caruncle, which the lower lid carries.
 *
 * @param mesh Skin with its charts.
 * @returns The vertices of the lower and the upper edge toward +Z, one for each
 *   section of the ring, by the side of the eye: minus one on the left and one on the
 *   right. A side is absent where half of a lid or more is.
 */
export function traceHumanLidRing(
  mesh: Pick<IAutoMovieHumanPreparedSkin, "owners" | "stationSpans"> &
    { readonly positions: ArrayLike<number>; readonly coordinates: ArrayLike<number> },
): Map<number, [number[], number[]]> {
  const { coordinates, owners, positions }: typeof mesh = mesh;
  const { stations, front }: typeof HUMAN_LID_RING = HUMAN_LID_RING;
  const drawn: readonly boolean[] = owners.map((name: string): boolean =>
    HUMAN_LID_OWNERS.has(name),
  );
  const found: Map<number, Map<number, { vertex: number; far: number }>> = new Map(
    [
      [-1, new Map()],
      [1, new Map()],
    ],
  );
  for (let v: number = 0; v < positions.length / 3; ++v) {
    if (!drawn[coordinates[3 * v]!]) continue;
    const across: number = Math.abs(coordinates[3 * v + 2]!) /
      (2 *
      Math.PI *
      front);
    if (across >= 1) continue;
    const station: number = stationOnHumanChart(mesh, v);
    const section: number = Math.round(station);
    const far: number = AutoMovieGeometryMath.hypot(across, station - section);
    const ring: Map<number, { vertex: number; far: number }> = found.get(
      positions[3 * v + 2]! < 0 ? -1 : 1,
    )!;
    if (far < (ring.get(section % stations)?.far ?? Infinity))
      ring.set(section % stations, { vertex: v, far });
  }
  const edges: Map<number, [number[], number[]]> = new Map();
  for (const [side, ring] of found) {
    // The lower lid is the first half of the ring.
    const [lower, upper]: number[][] = [0, 1].map((half: number): number[] =>
      [...ring].filter(([section]): boolean => Number(section >= stations / 2) === half)
        .map(([, { vertex }]): number => vertex)
        .sort((a: number, b: number): number => positions[3 * a + 2]! - positions[3 * b + 2]!));
    if (Math.min(lower!.length, upper!.length) >= stations / 4)
      edges.set(side, [lower!, upper!]);
  }
  return edges;
}
