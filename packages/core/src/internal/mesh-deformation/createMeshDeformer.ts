import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshTopologyOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieJacobianCofactor,
  IAutoMovieMesh,
  IAutoMovieMeshDeformationField,
  IAutoMovieMeshDeformationInfluence,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPackedField } from "./IPackedField";
import { assertDeformedTriangles } from "./assertDeformedTriangles";

const powBinary64 = AutoMovieGeometryBinary64Operations.powBinary64;
const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;
const cofactorJacobian = AutoMovieGeometryMath.cofactorJacobian;
const resolveMeshPhysicalVertices = AutoMovieGeometryMath.resolveMeshPhysicalVertices;
const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;
const add = AutoMovieGeometryVector3.add;
const create = AutoMovieGeometryVector3.create;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;
const toTuple = AutoMovieGeometryVector3.toTuple;

export function createMeshDeformer(
  fields: readonly IAutoMovieMeshDeformationField[],
): (
  mesh: IAutoMovieMesh,
  influence?: readonly IAutoMovieMeshDeformationInfluence[],
) => IAutoMovieMesh {
  const packed: IPackedField[] = fields.map(
    (field: IAutoMovieMeshDeformationField): IPackedField => {
      const center: number[] = toTuple(field.center);
      const radius: number[] = toTuple(field.radius);
      const displacement: number[] = toTuple(
        field.displacement,
      );
      const stretch: number[] = toTuple(field.stretch);
      if (radius.some((value: number): boolean => value <= 0))
        throw new Error(
          "Mesh deformation fields need vectors and strictly positive radii.",
        );
      return { center, radius, displacement, stretch };
    },
  );
  return (
    mesh: IAutoMovieMesh,
    influence?: readonly IAutoMovieMeshDeformationInfluence[],
  ): IAutoMovieMesh => {
    if (mesh.physicalVertices !== undefined) resolveMeshPhysicalVertices(mesh);
    const indices: number[] = triangleIndicesOf(mesh, "Mesh deformation");
    if (
      mesh.normals !== null &&
      mesh.normals.length !== mesh.positions.length
    )
      throw new Error(
        "Mesh deformation needs complete positions, aligned normals and resident triangle indices.",
      );
    if (
      influence !== undefined &&
      (influence.length !== mesh.positions.length / 3 ||
        influence.some(
          ({ weight }: IAutoMovieMeshDeformationInfluence): boolean =>
            weight < 0 || weight > 1,
        ))
    )
      throw new Error("Mesh influence needs one bounded weight per vertex.");
    const positions: number[] = [];
    const normals: number[] | null = mesh.normals === null ? null : [];
    // Store the analytic cofactor matrix even when shading normals are absent.
    // Topological orientation belongs to each source face's winding, not to
    // smooth normals supplied by a caller or reconstructed from the result.
    const cofactors: number[][] = [];
    for (
      let vertex: number = 0;
      vertex < mesh.positions.length;
      vertex += 3
    ) {
      const point: number[] = mesh.positions.slice(vertex, vertex + 3);
      const target: number[] = [...point];
      const jacobian: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      for (const field of packed) {
        const dx: number = point[0]! - field.center[0]!;
        const dy: number = point[1]! - field.center[1]!;
        const dz: number = point[2]! - field.center[2]!;
        // A compact field and its derivative are zero outside its support.
        // Reject the bounding box before allocating vectors or evaluating the
        // ellipsoid, since local anatomy affects only a small part of a mesh.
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
          (sum: number, value: number): number => sum + value ** 2,
          0,
        );
        if (squared >= 1) continue;
        const remaining: number = 1 - squared;
        const weight: number = powBinary64(remaining, 3);
        const derivative: number = -6 * remaining ** 2;
        for (let row: number = 0; row < 3; row++) {
          const movement: number =
            field.displacement[row]! + field.stretch[row]! * delta[row]!;
          target[row] += weight * movement;
          // Finite displacements and stretches can overflow their sum.
          if (
            overflowsBinary64(movement) ||
            overflowsBinary64(target[row]!)
          )
            throw new Error(
              "Mesh deformation must not overflow and must preserve local surface orientation.",
            );
          for (let column: number = 0; column < 3; column++)
            // Form movement*gradient(weight) as a dimensionless ratio. A
            // physical radius squared can underflow/overflow even when this
            // product is finite, including a neutral field's exact zero term.
            jacobian[row * 3 + column] +=
              derivative *
              ((movement * coordinates[column]!) / field.radius[column]!);
          jacobian[row * 3 + row] += weight * field.stretch[row]!;
        }
      }
      if (influence !== undefined) {
        const sample: IAutoMovieMeshDeformationInfluence =
          influence[vertex / 3]!;
        const gradient: number[] = toTuple(sample.gradient);
        for (let row: number = 0; row < 3; row++) {
          const displacement: number = target[row]! - point[row]!;
          target[row] = point[row]! + sample.weight * displacement;
          for (let column: number = 0; column < 3; column++) {
            const identity: number = row === column ? 1 : 0;
            jacobian[3 * row + column] =
              identity +
              sample.weight * (jacobian[3 * row + column]! - identity) +
              displacement * gradient[column]!;
          }
        }
      }
      const { matrix }: IAutoMovieJacobianCofactor =
        cofactorJacobian(jacobian);
      if (target.some(overflowsBinary64))
        throw new Error(
          "Mesh deformation must not overflow and must preserve local surface orientation.",
        );
      positions.push(target[0]!, target[1]!, target[2]!);
      cofactors.push(matrix);
      if (normals !== null) {
        const bc: IAutoMovieVector3 = create(
          matrix[0]!,
          matrix[3]!,
          matrix[6]!,
        );
        const ca: IAutoMovieVector3 = create(
          matrix[1]!,
          matrix[4]!,
          matrix[7]!,
        );
        const ab: IAutoMovieVector3 = create(
          matrix[2]!,
          matrix[5]!,
          matrix[8]!,
        );
        const normal: IAutoMovieVector3 = normalize(
          add(
            add(
              scale(bc, mesh.normals![vertex]!),
              scale(ca, mesh.normals![vertex + 1]!),
            ),
            scale(ab, mesh.normals![vertex + 2]!),
          ),
        );
        normals.push(normal.x, normal.y, normal.z);
      }
    }
    assertDeformedTriangles(mesh.positions, positions, indices, cofactors);
    const result: IAutoMovieMesh = {
      ...mesh,
      positions,
      normals,
      ...(mesh.physicalVertices === undefined
        ? {}
        : {
            physicalVertices: {
              sources: mesh.physicalVertices.sources.map(
                (
                  source: IAutoMovieMeshPhysicalSource,
                ): IAutoMovieMeshPhysicalSource => ({ ...source }),
              ),
              vertices: mesh.physicalVertices.vertices.slice(),
            },
          }),
    };
    if (result.physicalVertices !== undefined)
      resolveMeshPhysicalVertices(result);
    return result;
  };
}
