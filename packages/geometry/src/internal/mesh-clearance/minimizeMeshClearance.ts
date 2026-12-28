import type {
  AutoMovieMeshDepthAxis,
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMovieMeshClearanceWitness,
  IAutoMovieMinimizeMeshClearance,
  IAutoMovieQuadraticRow,
  IAutoMovieResult,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { missGeometry } from "../geometry-result/missGeometry";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { solveBoundedDisplacement } from "../quadratic-program/solveBoundedDisplacement";
import type { IMinimizeMeshClearanceConstraint } from "./IMinimizeMeshClearanceConstraint";
import type { IMinimizeMeshClearanceMeasuredItem } from "./IMinimizeMeshClearanceMeasuredItem";
import { measureMeshClearance } from "./measureMeshClearance";

export function minimizeMeshClearance(
  front: IAutoMovieMesh,
  back: IAutoMovieMesh,
  axis: AutoMovieMeshDepthAxis,
  asked: number = 0,
): IAutoMovieResult<
  IAutoMovieMinimizeMeshClearance.IResult,
  IAutoMovieGeometryError,
  IAutoMovieMinimizeMeshClearance.IResult | null
> {
  const errors: IAutoMovieGeometryError[] = [];
  const clearance: number = Math.max(0, asked);
  if (asked < 0)
    errors.push(
      missGeometry("measurement", "Minimum mesh clearance must be nonnegative; 0 was taken.", {
        path: "$input.clearance",
        value: asked,
      }),
    );
  /** The travel, beside what is wrong with it. */
  function answer(
    value: IAutoMovieMinimizeMeshClearance.IResult,
  ): IAutoMovieResult<IAutoMovieMinimizeMeshClearance.IResult, IAutoMovieGeometryError> {
    return errors.length === 0
      ? { success: true, value }
      : { success: false, value, errors };
  }
  const witnesses: IAutoMovieMeshClearanceWitness[] = [];
  let measured: IMinimizeMeshClearanceMeasuredItem[];
  try {
    measured = measureMeshClearance(
      front,
      back,
      axis,
      (witness: IAutoMovieMeshClearanceWitness): void => {
        witnesses.push(witness);
      },
    );
  } catch (error) {
    const refused: ReturnType<typeof refuseGeometry> = refuseGeometry(
      "measurement",
      (error as Error).message,
    );
    return { ...refused, errors: [...errors, ...refused.errors] };
  }
  // The measurement admitted the index buffer; null means vertex triples.
  const indices: IAutoMovieMesh["indices"] = front.indices;
  const corners: number = indices?.length ?? front.positions.length / 3;
  const vertexAt = (corner: number): number =>
    indices === null ? corner : indices[corner]!;
  const caps: Map<number, number> = new Map();
  for (const { triangle, minimum } of measured) {
    const deficit: number = clearance - minimum;
    if (deficit <= 0) continue;
    for (let k: number = 0; k < 3; ++k) {
      const vertex: number = vertexAt(3 * triangle + k);
      caps.set(vertex, Math.max(caps.get(vertex) ?? 0, deficit));
    }
  }
  if (caps.size === 0) return answer([]);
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
  for (let i: number = 0; i < corners; i += 3) {
    // A triangle none of whose corners travels gives its mass to none.
    const ids: readonly (number | undefined)[] = [
      lookup.get(vertexAt(i)),
      lookup.get(vertexAt(i + 1)),
      lookup.get(vertexAt(i + 2)),
    ];
    if (ids.every((id: number | undefined): boolean => id === undefined)) continue;
    const a: number = 3 * vertexAt(i);
    const b: number = 3 * vertexAt(i + 1);
    const c: number = 3 * vertexAt(i + 2);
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
      hypotBinary64(
        u[1]! * v[2]! - u[2]! * v[1]!,
        u[2]! * v[0]! - u[0]! * v[2]!,
        u[0]! * v[1]! - u[1]! * v[0]!,
      ) / 6;
    for (const id of ids) if (id !== undefined) mass[id] += area;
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
  const solved: ReturnType<typeof solveBoundedDisplacement> =
    solveBoundedDisplacement({
      mass: mass.map((value: number): number => value / mean),
      upper: upper.map((value: number): number => value / unit),
      constraints,
      tolerance: 1e-7,
      // Every round admits at least one further row, so no more can be needed.
      maximumRounds: constraints.length + 1,
    });
  // Every row is met when each vertex goes as far as it may.
  if (!solved.success)
    errors.push(
      missGeometry(
        "construction",
        "The least travel that restores the clearance was not found; every vertex goes as far as its largest deficit, which restores it.",
        { path: "$input.front", value: solved.errors.map((
          { reason }: IAutoMovieGeometryError,
        ): string => reason) },
      ),
    );
  return answer(
    vertices.map(
      (
        vertex: number,
        i: number,
      ): IAutoMovieMinimizeMeshClearance.IVertexTravel => ({
        vertex,
        distance: solved.success ? solved.value.travel[i]! * unit : upper[i]!,
      }),
    ),
  );
}
