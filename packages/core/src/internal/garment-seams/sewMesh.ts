import type {
  IAutoMovieGarmentRim,
  IAutoMovieGarmentStitch,
  IAutoMovieGarmentTopology,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { createDisjointSet } from "../disjoint-set/createDisjointSet";
import { findDisjointSet } from "../disjoint-set/findDisjointSet";
import { joinDisjointSet } from "../disjoint-set/joinDisjointSet";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { planarCross } from "../planar-intersection/planarCross";
import type { ISewingMesh } from "./ISewingMesh";

export function sewMesh(
  mesh: ISewingMesh,
  seams: IAutoMovieGarmentStitch[],
  particles: number[],
  count: number,
  density: number,
): IAutoMovieResult<IAutoMovieGarmentTopology, IAutoMovieGeometryError, null> {
  const { flat, panels, indices, openings } = mesh;
  const masses: number[] = new Array<number>(count).fill(0);
  const directed: Map<string, number> = new Map();
  const next: Map<number, number> = new Map();
  const names: Map<number, string> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const share: number = density * planarCross(
      flat[indices[i]!]!, flat[indices[i + 1]!]!, flat[indices[i + 2]!]!,
    ) / 6;
    if (!(share > 0 && Number.isFinite(share)))
      return refuseGeometry("mesh", "Invalid material triangle mass", { path: `indices[${i}]` });
    for (let k: number = 0; k < 3; ++k) {
      const draw: number = indices[i + k]!;
      const a: number = particles[draw]!;
      const b: number = particles[indices[i + (k + 1) % 3]!]!;
      const key: string = `${a}:${b}`;
      if (a === b || directed.has(key))
        return refuseGeometry("mesh", "Collapsed or nonmanifold sewn edge", { value: [a, b] });
      directed.set(key, i + k);
      masses[a] = masses[a]! + share;
    }
  }
  // The cloth a dart folds behind the surface hangs on the dart's legs, each
  // corner with a third of its triangle like the rest of the cloth.
  const { folds } = mesh;
  for (let i: number = 0; i < folds.length; i += 3) {
    const share: number = density * planarCross(
      flat[folds[i]!]!, flat[folds[i + 1]!]!, flat[folds[i + 2]!]!,
    ) / 6;
    for (let k: number = 0; k < 3; ++k)
      masses[particles[folds[i + k]!]!]! += share;
  }
  if (masses.some((m: number): boolean => !(m > 0 && Number.isFinite(m))))
    return refuseGeometry("mesh", "Unrepresentable particle mass");
  // Connect incident faces across twins. A single fan per particle excludes
  // pinched vertices even if every edge has acceptable incidence.
  const fans: number[] = createDisjointSet(indices.length);
  function successor(i: number): number {
    return i % 3 === 2 ? i - 2 : i + 1;
  }
  for (const i of directed.values()) {
    const draw: number = indices[i]!;
    const a: number = particles[draw]!;
    const b: number = particles[indices[successor(i)]!]!;
    const twin: number | undefined = directed.get(`${b}:${a}`);
    if (twin !== undefined) {
      joinDisjointSet(fans, i, successor(twin));
      continue;
    }
    const name: string | undefined = openings.get(draw);
    if (name === undefined || next.has(a))
      return refuseGeometry("mesh", "Unpaired seam or branched rim", { value: a });
    next.set(a, b);
    names.set(a, name);
  }
  if (next.size !== openings.size)
    return refuseGeometry("mesh", "Sewing closed an authored opening");
  const seen: Map<number, number> = new Map();
  for (const [i, draw] of indices.entries()) {
    const vertex: number = particles[draw]!;
    const fan: number = findDisjointSet(fans, i);
    if (seen.has(vertex) && seen.get(vertex) !== fan)
      return refuseGeometry("mesh", "Disconnected particle fan", { value: vertex });
    seen.set(vertex, fan);
  }
  const rims: IAutoMovieGarmentRim[] = [];
  for (const start of next.keys()) {
    const cycle: number[] = [];
    let at: number = start;
    do {
      if (!next.has(at))
        return refuseGeometry("mesh", "Broken rim cycle", { value: at });
      cycle.push(at);
      const current: number = at;
      at = next.get(at)!;
      next.delete(current);
    } while (at !== start);
    rims.push({
      particles: cycle,
      names: cycle.map((v: number): string => names.get(v)!),
    });
  }
  return {
    success: true,
    value: { flat, panels, particles, indices, masses, seams, rims },
  };
}
