import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshTopologyOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryValidationDiagnosticsOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieMeshTransform,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { representableVector } from "../geometry-admission/representableVector";

import { MINIMUM_NORMAL } from "./MINIMUM_NORMAL";
import { inverseScaleDirection } from "./inverseScaleDirection";

const resolveMeshPhysicalVertices = AutoMovieGeometryMath.resolveMeshPhysicalVertices;
const triangleIndicesOf = AutoMovieGeometryMeshTopologyOperations.triangleIndicesOf;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const UNIT_QUATERNION_EPSILON = AutoMovieGeometryValidationDiagnosticsOperations.UNIT_QUATERNION_EPSILON;
const normalize = AutoMovieGeometryVector3.normalize;

export function transformMesh(
  mesh: IAutoMovieMesh,
  transform: IAutoMovieMeshTransform,
): IAutoMovieMesh {
  if (mesh.skin !== null)
    throw new Error("procedural mesh transform does not accept skinning");
  const triangles: number[] = triangleIndicesOf(mesh, "mesh transform");
  if (mesh.physicalVertices !== undefined) resolveMeshPhysicalVertices(mesh);
  const translation: IAutoMovieVector3 = transform.translation ?? {
    x: 0,
    y: 0,
    z: 0,
  };
  const rotation: IAutoMovieQuaternion = transform.rotation ?? {
    x: 0,
    y: 0,
    z: 0,
    w: 1,
  };
  const rotationLength: number = Math.hypot(
    rotation.x,
    rotation.y,
    rotation.z,
    rotation.w,
  );
  if (Math.abs(rotationLength - 1) > UNIT_QUATERNION_EPSILON)
    throw new Error("mesh transform rotation must be a unit quaternion");
  const scale: IAutoMovieVector3 = transform.scale ?? { x: 1, y: 1, z: 1 };
  if (scale.x === 0 || scale.y === 0 || scale.z === 0)
    throw new Error("mesh transform scale may not collapse an axis");
  const positions: number[] = [];
  for (let index: number = 0; index < mesh.positions.length; index += 3) {
    const position: IAutoMovieVector3 = {
      x: mesh.positions[index]!,
      y: mesh.positions[index + 1]!,
      z: mesh.positions[index + 2]!,
    };
    const scaled: IAutoMovieVector3 = {
      x: position.x * scale.x,
      y: position.y * scale.y,
      z: position.z * scale.z,
    };
    // Detects overflow of this code's own scaling before the rotation's zero
    // terms would turn it into an unreadable coordinate.
    if (!representableVector(scaled))
      throw new Error("mesh transform positions must remain finite");
    const placed: IAutoMovieVector3 = rotateVector(rotation, scaled);
    const x: number = placed.x + translation.x,
      y: number = placed.y + translation.y,
      z: number = placed.z + translation.z;
    // Detects overflow of this code's own placement, not an invalid input.
    if (!representableVector({ x, y, z }))
      throw new Error("mesh transform positions must remain finite");
    positions.push(x, y, z);
  }
  const source: readonly number[] = mesh.normals ?? [];
  const normals: number[] = [];
  for (let index: number = 0; index < source.length; index += 3) {
    const normal: IAutoMovieVector3 = {
      x: source[index]!,
      y: source[index + 1]!,
      z: source[index + 2]!,
    };
    let inverse: IAutoMovieVector3 = {
      x: normal.x / scale.x,
      y: normal.y / scale.y,
      z: normal.z / scale.z,
    };
    // The first condition detects overflow of this code's own inverse scale,
    // not an invalid input; the rest select the underflow recovery.
    if (
      !representableVector(inverse) ||
      (normal.x !== 0 && Math.abs(inverse.x) < MINIMUM_NORMAL) ||
      (normal.y !== 0 && Math.abs(inverse.y) < MINIMUM_NORMAL) ||
      (normal.z !== 0 && Math.abs(inverse.z) < MINIMUM_NORMAL)
    )
      inverse = inverseScaleDirection(normal, scale);
    let turned: IAutoMovieVector3 = normalize(rotateVector(rotation, inverse));
    // Both checks detect overflow of this code's own rotation, not an invalid
    // input; the first retries from the prenormalized direction.
    if (!representableVector(turned))
      turned = normalize(
        rotateVector(
          rotation,
          normalize(inverse),
        ),
      );
    if (!representableVector(turned))
      throw new Error("mesh transform normals must remain finite");
    normals.push(turned.x, turned.y, turned.z);
  }
  const mirrored: boolean =
    Math.sign(scale.x) * Math.sign(scale.y) * Math.sign(scale.z) < 0;
  const indices: number[] = [];
  for (let index: number = 0; index < triangles.length; index += 3)
    indices.push(
      triangles[index]!,
      triangles[index + (mirrored ? 2 : 1)]!,
      triangles[index + (mirrored ? 1 : 2)]!,
    );
  const result: IAutoMovieMesh = {
    positions,
    normals: mesh.normals === null ? null : normals,
    uvs: mesh.uvs === null ? null : [...mesh.uvs],
    ...(mesh.colors === undefined ? {} : { colors: [...mesh.colors] }),
    ...(mesh.reliefWeights === undefined
      ? {}
      : { reliefWeights: [...mesh.reliefWeights] }),
    indices,
    skin: null,
    ...(mesh.physicalVertices === undefined
      ? {}
      : {
          physicalVertices: {
            sources: mesh.physicalVertices.sources.map(
              (
                entry: IAutoMovieMeshPhysicalSource,
              ): IAutoMovieMeshPhysicalSource => ({
                ...entry,
              }),
            ),
            vertices: mesh.physicalVertices.vertices.slice(),
          },
        }),
  };
  if (result.physicalVertices !== undefined)
    resolveMeshPhysicalVertices(result);
  return result;
}
