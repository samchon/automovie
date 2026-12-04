import { AutoMovieEngineLoftJet } from "@automovie/engine";
import type { IAutoMovieHumanBodyCalibration, IAutoMovieHumanBodySurfaceNormals, IAutoMovieLoftChain } from "@automovie/interface";

import { AGREE } from "./AGREE";
import { stationJet } from "./stationJet";
import { place } from "./place";

export function surfaceNormals(
  calibration: IAutoMovieHumanBodyCalibration,
  coordinates: readonly number[],
  mesh: number[],
): number[] {
  const out: number[] = [...mesh];
  const cosine: number = Math.cos((AGREE * Math.PI) / 180);
  const cache: Map<
    number,
    Map<number, IAutoMovieHumanBodySurfaceNormals.IStationJet>
  > = new Map();
  for (let v: number = 0; 3 * v + 2 < coordinates.length; v++) {
    const index: number = coordinates[3 * v]!;
    const s: number = coordinates[3 * v + 1]!;
    const t: number = coordinates[3 * v + 2]!;
    if (index === Infinity || t === Infinity) continue;
    const target: IAutoMovieLoftChain = calibration.chains[index]!;

    // Owned cap Point0 is sufficient for geometry, not physical2. Keep
    // existing triangle normals outside the principal regular jet domain.
    if (
      (target.pole?.source !== undefined ||
        target.opposite?.source !== undefined) &&
      (s < target.layers[0]!.y || s > target.layers.at(-1)!.y)
    )
      continue;

    // A chain with jets has its exact normal, oriented with the mesh's.
    if (AutoMovieEngineLoftJet.carries(target)) {
      const n: [number, number, number] | null = AutoMovieEngineLoftJet.normal(
        AutoMovieEngineLoftJet.at(target, s, t),
      );
      if (n === null) continue;
      const c: number =
        n[0] * mesh[3 * v]! +
        n[1] * mesh[3 * v + 1]! +
        n[2] * mesh[3 * v + 2]!;
      if (Math.abs(c) < cosine) continue;
      for (let k: number = 0; k < 3; k++)
        out[3 * v + k] = (c < 0 ? -1 : 1) * n[k]!;
      continue;
    }
    // By chain and station (numbers, so a station's two zeros share an
    // entry as their text did).
    let stations:
      | Map<number, IAutoMovieHumanBodySurfaceNormals.IStationJet>
      | undefined = cache.get(index);
    if (stations === undefined) cache.set(index, (stations = new Map()));
    let jet: IAutoMovieHumanBodySurfaceNormals.IStationJet | undefined =
      stations.get(s);
    if (jet === undefined) {
      jet = stationJet(target, s);
      stations.set(s, jet);
    }
    const a: [number, number, number] = place(target, jet.lo, t);
    const b: [number, number, number] = place(target, jet.hi, t);
    const dt: [number, number, number] = jet.here(t).t;
    const ds: number[] = [0, 1, 2].map((k: number): number => b[k]! - a[k]!);
    const n: number[] = [
      dt[1]! * ds[2]! - dt[2]! * ds[1]!,
      dt[2]! * ds[0]! - dt[0]! * ds[2]!,
      dt[0]! * ds[1]! - dt[1]! * ds[0]!,
    ];
    const length: number = Math.hypot(n[0]!, n[1]!, n[2]!);
    if (length <= 1e-12) continue;
    const m: number[] = mesh.slice(3 * v, 3 * v + 3);
    let c: number = (n[0]! * m[0]! + n[1]! * m[1]! + n[2]! * m[2]!) / length;
    const sign: number = c < 0 ? -1 : 1;
    c *= sign;
    if (c < cosine) continue;
    for (let k: number = 0; k < 3; k++)
      out[3 * v + k] = (sign * n[k]!) / length;
  }
  return out;
}
