import { solveBoundedDisplacement } from "../quadratic-program/solveBoundedDisplacement";
import type {
  AutoMovieMeshDepthAxis,
  IAutoMovieMesh,
  IAutoMovieMeshClearanceWitness,
  IAutoMovieMinimizeMeshClearance,
  IAutoMovieQuadraticRow,
} from "@automovie/interface";

import type { IMinimizeMeshClearanceConstraint } from "./IMinimizeMeshClearanceConstraint";
import type { IMinimizeMeshClearanceMeasuredItem } from "./IMinimizeMeshClearanceMeasuredItem";
import type { IMinimizeMeshClearanceSolved } from "./IMinimizeMeshClearanceSolved";
import { measureMeshClearance } from "./measureMeshClearance";

export function minimizeMeshClearance(
  front: IAutoMovieMesh,
  back: IAutoMovieMesh,
  axis: AutoMovieMeshDepthAxis,
  clearance: number = 0,
): IAutoMovieMinimizeMeshClearance.IResult {
  if (clearance < 0)
    throw new Error("Minimum mesh clearance must be nonnegative.");
  const witnesses: IAutoMovieMeshClearanceWitness[] = [];
  const measured: IMinimizeMeshClearanceMeasuredItem[] = measureMeshClearance(
    front,
    back,
    axis,
    (witness: IAutoMovieMeshClearanceWitness): void => {
      witnesses.push(witness);
    },
  );
  // The measurement admitted the index buffer; null means vertex triples.
  const indices: number[] | Uint16Array | Uint32Array =
    front.indices ??
    Array.from(
      { length: front.positions.length / 3 },
      (_: unknown, i: number): number => i,
    );
  const caps: Map<number, number> = new Map();
  for (const { triangle, minimum } of measured) {
    const deficit: number = clearance - minimum;
    if (deficit <= 0) continue;
    for (const vertex of indices.slice(3 * triangle, 3 * triangle + 3))
      caps.set(vertex, Math.max(caps.get(vertex) ?? 0, deficit));
  }
  if (caps.size === 0) return [];
  const vertices: number[] = [...caps.keys()].sort(
    (a: number, b: number): number => a - b,
  );
  const lookup: Map<number, number> = new Map(
    vertices.map((vertex: number, index: number): [number, number] => [
      vertex,
      index,
    ]),
  );
  const mass: number[] = vertices.map((): number => 0);
  const p: ArrayLike<number> = front.positions;
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = 3 * indices[i]!;
    const b: number = 3 * indices[i + 1]!;
    const c: number = 3 * indices[i + 2]!;
    const u: number[] = [
      p[b]! - p[a]!,
      p[b + 1]! - p[a + 1]!,
      p[b + 2]! - p[a + 2]!,
    ];
    const v: number[] = [
      p[c]! - p[a]!,
      p[c + 1]! - p[a + 1]!,
      p[c + 2]! - p[a + 2]!,
    ];
    // One third of physical triangle area is each incident vertex's lumped mass.
    const area: number =
      Math.hypot(
        u[1]! * v[2]! - u[2]! * v[1]!,
        u[2]! * v[0]! - u[0]! * v[2]!,
        u[0]! * v[1]! - u[1]! * v[0]!,
      ) / 6;
    for (const vertex of indices.slice(i, i + 3)) {
      const id: number | undefined = lookup.get(vertex);
      if (id !== undefined) mass[id] += area;
    }
  }
  const upper: number[] = vertices.map((id: number): number => caps.get(id)!);
  let unit: number = 0;
  let mean: number = 0;
  for (let i: number = 0; i < upper.length; i++) {
    unit = Math.max(unit, upper[i]!);
    mean += mass[i]! / mass.length;
  }
  const constraints: IMinimizeMeshClearanceConstraint[] = witnesses.map(
    (
      witness: IAutoMovieMeshClearanceWitness,
    ): { group: number; row: IAutoMovieQuadraticRow } => {
      const ids: number[] = [];
      const weights: number[] = [];
      for (let i: number = 0; i < witness.vertices.length; i++) {
        const id: number | undefined = lookup.get(witness.vertices[i]!);
        if (id !== undefined) {
          ids.push(id);
          weights.push(witness.weights[i]!);
        }
      }
      return {
        group: witness.triangle,
        row: {
          indices: ids,
          weights,
          lower: (clearance - witness.gap) / unit,
          upper: null,
        },
      };
    },
  );
  const solved: IMinimizeMeshClearanceSolved =
    solveBoundedDisplacement({
      mass: mass.map((value: number): number => value / mean),
      upper: upper.map((value: number): number => value / unit),
      constraints,
      tolerance: 1e-7,
      // Every round admits at least one further row, so no more can be needed.
      maximumRounds: constraints.length + 1,
    });
  return vertices.map(
    (vertex: number, i: number): { vertex: number; distance: number } => ({
      vertex,
      distance: solved.travel[i]! * unit,
    }),
  );
}
