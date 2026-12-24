import type {
  IAutoMovieGeometryError,
  IAutoMovieJacobianCofactor,
  IAutoMovieMesh,
  IAutoMovieMeshDeformationField,
  IAutoMovieMeshDeformationInfluence,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { representableBinary64 } from "../binary64/representableBinary64";
import { missGeometry } from "../geometry-result/missGeometry";
import { readJacobianCofactor } from "../matrix/matrixDifferentials";
import { admitTriangleIndicesOf } from "../mesh-topology/admitTriangleIndicesOf";
import { resolveMeshPhysicalVertices } from "../mesh-topology/physicalMeshPartition";
import { create, normalize, toTuple } from "../vectors/vector3";
import type { IDeformedTriangleFault } from "./IDeformedTriangleFault";
import type { IPackedField } from "./IPackedField";
import { listDeformedTriangleFaults } from "./listDeformedTriangleFaults";

export function createMeshDeformer(
  fields: readonly IAutoMovieMeshDeformationField[],
): (
  mesh: IAutoMovieMesh,
  influence?: readonly IAutoMovieMeshDeformationInfluence[],
) => IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, IAutoMovieMesh | null> {
  const packed: IPackedField[] = [];
  const omitted: IAutoMovieGeometryError[] = [];
  for (const [index, field] of fields.entries()) {
    const radius: number[] = toTuple(field.radius);
    if (radius.some((value: number): boolean => value <= 0)) {
      omitted.push(
        missGeometry(
          "construction",
          "Mesh deformation fields need vectors and strictly positive radii; this field moves nothing.",
          { path: `$input.fields[${index}].radius`, value: { ...field.radius } },
        ),
      );
      continue;
    }
    packed.push({
      center: toTuple(field.center),
      radius,
      displacement: toTuple(field.displacement),
      stretch: toTuple(field.stretch),
    });
  }
  return (
    mesh: IAutoMovieMesh,
    influence?: readonly IAutoMovieMeshDeformationInfluence[],
  ): IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, IAutoMovieMesh | null> => {
    const errors: IAutoMovieGeometryError[] = [...omitted];
    const admitted: ReturnType<typeof admitTriangleIndicesOf> =
      admitTriangleIndicesOf(mesh, "Mesh deformation");
    if (!admitted.success)
      return { success: false, value: null, errors: [...errors, ...admitted.errors] };
    const indices: ArrayLike<number> = admitted.value;
    const { physicalVertices, ...plain }: IAutoMovieMesh = mesh;
    let lineage: IAutoMovieMesh["physicalVertices"] = physicalVertices;
    /** Leave out a source correspondence that does not hold at these points. */
    function admitLineage(
      positions: IAutoMovieMesh["positions"],
      when: string,
    ): void {
      if (lineage === undefined) return;
      try {
        resolveMeshPhysicalVertices({ positions, physicalVertices: lineage });
      } catch (error) {
        errors.push(
          missGeometry(
            "mesh",
            `${(error as Error).message} The mesh ${when} keeps no source correspondence.`,
            { path: "$input.mesh.physicalVertices" },
          ),
        );
        lineage = undefined;
      }
    }
    admitLineage(mesh.positions, "given to a deformation");
    const aligned: boolean =
      mesh.normals === null || mesh.normals.length === mesh.positions.length;
    if (!aligned)
      errors.push(
        missGeometry(
          "mesh",
          "Mesh deformation needs complete positions, aligned normals and resident triangle indices; these normals are left out.",
          { path: "$input.mesh.normals", value: mesh.normals!.length },
        ),
      );
    if (influence !== undefined) {
      const wide: number[] = [];
      for (const [vertex, { weight }] of influence.entries())
        if (weight < 0 || weight > 1) wide.push(vertex);
      if (influence.length !== mesh.positions.length / 3)
        errors.push(
          missGeometry(
            "construction",
            "Mesh influence needs one bounded weight per vertex; a vertex without one moves with the whole field.",
            { path: "$input.influence", value: influence.length },
          ),
        );
      if (wide.length !== 0)
        errors.push(
          missGeometry(
            "construction",
            "Mesh influence needs one bounded weight per vertex; each of these counts as the nearest of 0 and 1.",
            { path: "$input.influence", value: wide },
          ),
        );
    }
    const positions: number[] = [];
    const normals: number[] | null = mesh.normals === null || !aligned
      ? null
      : [];
    // Store the analytic cofactor matrix even when shading normals are absent.
    // Topological orientation belongs to each source face's winding, not to
    // smooth normals supplied by a caller or reconstructed from the result.
    const cofactors: number[][] = [];
    // Vertices that a field throws out of the range of numbers stay in place.
    const still: number[] = [];
    // Vertices where the field turns its surroundings over or presses them flat.
    const folded: number[] = [];
    for (
      let vertex: number = 0;
      vertex < mesh.positions.length;
      vertex += 3
    ) {
      const point: number[] = [
        mesh.positions[vertex]!,
        mesh.positions[vertex + 1]!,
        mesh.positions[vertex + 2]!,
      ];
      let target: number[] = point.slice();
      let jacobian: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      for (const field of packed) {
        const dx: number = point[0]! - field.center[0]!;
        const dy: number = point[1]! - field.center[1]!;
        const dz: number = point[2]! - field.center[2]!;
        // A compact field and its derivative are zero outside its support.
        // Reject the bounding box before allocating vectors or evaluating the
        // ellipsoid, since a local field affects only a small part of a mesh.
        if (
          Math.abs(dx) >= field.radius[0]! ||
          Math.abs(dy) >= field.radius[1]! ||
          Math.abs(dz) >= field.radius[2]!
        )
          continue;
        const delta: number[] = [dx, dy, dz];
        const coordinates: number[] = delta.map(
          (value: number, axis: number): number =>
            value / field.radius[axis]!,
        );
        const squared: number = coordinates.reduce(
          (sum: number, value: number): number => sum + value * value,
          0,
        );
        if (squared >= 1) continue;
        const remaining: number = 1 - squared;
        const weight: number = remaining * remaining * remaining;
        const derivative: number = -6 * remaining * remaining;
        for (let row: number = 0; row < 3; row++) {
          const movement: number =
            field.displacement[row]! + field.stretch[row]! * delta[row]!;
          target[row]! += weight * movement;
          for (let column: number = 0; column < 3; column++)
            // Form movement*gradient(weight) as a dimensionless ratio. A
            // physical radius squared can underflow/overflow even when this
            // product is finite, including a neutral field's exact zero term.
            jacobian[row * 3 + column]! +=
              derivative *
              ((movement * coordinates[column]!) / field.radius[column]!);
          jacobian[row * 3 + row]! += weight * field.stretch[row]!;
        }
      }
      const sample: IAutoMovieMeshDeformationInfluence | undefined =
        influence?.[vertex / 3];
      if (sample !== undefined) {
        const share: number = Math.max(0, Math.min(1, sample.weight));
        const gradient: number[] = toTuple(sample.gradient);
        for (let row: number = 0; row < 3; row++) {
          const displacement: number = target[row]! - point[row]!;
          target[row] = point[row]! + share * displacement;
          for (let column: number = 0; column < 3; column++) {
            const identity: number = row === column ? 1 : 0;
            jacobian[3 * row + column] =
              identity +
              share * (jacobian[3 * row + column]! - identity) +
              displacement * gradient[column]!;
          }
        }
      }
      if (!target.every(representableBinary64)) {
        still.push(vertex / 3);
        target = point;
        jacobian = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      }
      const { matrix, determinant }: IAutoMovieJacobianCofactor =
        readJacobianCofactor(jacobian);
      if (!representableBinary64(determinant) || determinant <= 0)
        folded.push(vertex / 3);
      positions.push(target[0]!, target[1]!, target[2]!);
      cofactors.push(matrix);
      if (normals !== null) {
        const nx: number = mesh.normals![vertex]!;
        const ny: number = mesh.normals![vertex + 1]!;
        const nz: number = mesh.normals![vertex + 2]!;
        const carried: number[] = [
          matrix[0]! * nx + matrix[1]! * ny + matrix[2]! * nz,
          matrix[3]! * nx + matrix[4]! * ny + matrix[5]! * nz,
          matrix[6]! * nx + matrix[7]! * ny + matrix[8]! * nz,
        ];
        const lost: boolean =
          !carried.every(representableBinary64) ||
          carried.every((value: number): boolean => value === 0);
        // Where the field carries no direction, the vertex keeps its own.
        const normal: IAutoMovieVector3 = lost
          ? create(nx, ny, nz)
          : normalize(create(carried[0], carried[1], carried[2]));
        normals.push(normal.x, normal.y, normal.z);
      }
    }
    if (still.length !== 0)
      errors.push(
        missGeometry(
          "construction",
          `Mesh deformation must not overflow; ${still.length} vertices, the first of them ${still[0]}, stay in their place.`,
          { path: "$input.fields", value: still },
        ),
      );
    if (folded.length !== 0)
      errors.push(
        missGeometry(
          "construction",
          `Mesh deformation must preserve local surface orientation; it folds or flattens the surface at ${folded.length} vertices, the first of them ${folded[0]}.`,
          {
            path: "$input.fields",
            value: folded,
            fix: "Widen the field, or move or stretch it less.",
          },
        ),
      );
    const faults: IDeformedTriangleFault[] = listDeformedTriangleFaults(
      mesh.positions,
      positions,
      indices,
      cofactors,
    );
    if (faults.length !== 0)
      errors.push(
        missGeometry(
          "mesh",
          `${faults[0]!.reason} ${faults.length} of the mesh's ${indices.length / 3} triangles are wrong.`,
          {
            path: "$input.fields",
            value: faults.map(({ triangle }: IDeformedTriangleFault): number => triangle),
            fix: "Divide the mesh finer there, or change the field.",
          },
        ),
      );
    admitLineage(positions, "that comes out of the deformation");
    const value: IAutoMovieMesh = {
      ...plain,
      positions,
      normals,
      ...(lineage === undefined
        ? {}
        : {
            physicalVertices: {
              sources: lineage.sources.map(
                (
                  source: IAutoMovieMeshPhysicalSource,
                ): IAutoMovieMeshPhysicalSource => ({ ...source }),
              ),
              vertices: lineage.vertices.slice(),
            },
          }),
    };
    return errors.length === 0
      ? { success: true, value }
      : { success: false, value, errors };
  };
}
