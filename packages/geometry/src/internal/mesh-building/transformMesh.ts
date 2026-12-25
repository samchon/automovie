import type {
  IAutoMovieMesh,
  IAutoMovieMeshPhysicalSource,
  IAutoMovieMeshTransform,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { MINIMUM_NORMAL_BINARY64 } from "../binary64/MINIMUM_NORMAL_BINARY64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { representableVector } from "../geometry-admission/representableVector";
import { resolveMeshPhysicalVertices } from "../mesh-topology/physicalMeshPartition";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import { rotateVector } from "../rotation/quaternion";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { normalize } from "../vectors/vector3";
import { extremeScale } from "../vectors/vector3/extremeScale";
import { allocateStream } from "./allocateStream";
import { inverseScaleDirection } from "./inverseScaleDirection";

/**
 * Place an unskinned mesh by per-axis scale, unit quaternion and metre
 * translation.
 *
 * Positions and normals must be finite triples. Scale is finite and nonzero
 * per axis, and rotation's norm may differ from one by at most 1e-6. Normals
 * take inverse scale and rotation before normalization. Reflection reverses
 * triangle winding, and finite zero normals remain zero. The result owns its
 * arrays and carries the supplied UVs, colours, relief weights and physical
 * correspondence. Aliases are checked before and after placement.
 *
 * UVs retain their original chart values. For finishes expressed in metres,
 * build at the intended size and use rigid translation and rotation for
 * placement.
 */
export function transformMesh(
  mesh: IAutoMovieMesh,
  transform: IAutoMovieMeshTransform,
): IAutoMovieMesh {
  if (mesh.skin !== null)
    throw new Error("procedural mesh transform does not accept skinning");
  const triangles: number[] | Uint16Array | Uint32Array = triangleIndicesOf(
    mesh,
    "mesh transform",
  );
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
  const qx: number = rotation.x;
  const qy: number = rotation.y;
  const qz: number = rotation.z;
  const qw: number = rotation.w;
  const rotationLength: number = hypotBinary64(qx, qy, qz, qw);
  if (Math.abs(rotationLength - 1) > UNIT_TOLERANCE)
    throw new Error("mesh transform rotation must be a unit quaternion");
  const scale: IAutoMovieVector3 = transform.scale ?? { x: 1, y: 1, z: 1 };
  const scx: number = scale.x;
  const scy: number = scale.y;
  const scz: number = scale.z;
  if (scx === 0 || scy === 0 || scz === 0)
    throw new Error("mesh transform scale may not collapse an axis");
  const trx: number = translation.x;
  const try_: number = translation.y;
  const trz: number = translation.z;

  const srcPositions: ArrayLike<number> = mesh.positions;
  const posLen: number = srcPositions.length;
  const positions: number[] | Float32Array = allocateStream(
    [mesh.positions],
    posLen,
  );
  for (let index: number = 0; index < posLen; index += 3) {
    const sx: number = srcPositions[index]! * scx;
    const sy: number = srcPositions[index + 1]! * scy;
    const sz: number = srcPositions[index + 2]! * scz;
    // Detects overflow of this code's own scaling before the rotation's zero
    // terms would turn it into an unreadable coordinate.
    if (
      Math.abs(sx) === Infinity ||
      Math.abs(sy) === Infinity ||
      Math.abs(sz) === Infinity
    )
      throw new Error("mesh transform positions must remain finite");
    const tx: number = 2 * (qy * sz - qz * sy);
    const ty: number = 2 * (qz * sx - qx * sz);
    const tz: number = 2 * (qx * sy - qy * sx);
    let rx: number = sx + qw * tx + (qy * tz - qz * ty);
    let ry: number = sy + qw * ty + (qz * tx - qx * tz);
    let rz: number = sz + qw * tz + (qx * ty - qy * tx);
    const finiteRotated: boolean =
      Math.abs(rx) < Infinity &&
      Math.abs(ry) < Infinity &&
      Math.abs(rz) < Infinity;
    if (!finiteRotated) {
      const recovered: IAutoMovieVector3 = rotateVector(rotation, {
        x: sx,
        y: sy,
        z: sz,
      });
      rx = recovered.x;
      ry = recovered.y;
      rz = recovered.z;
    }
    const x: number = rx + trx;
    const y: number = ry + try_;
    const z: number = rz + trz;
    positions[index] = x;
    positions[index + 1] = y;
    positions[index + 2] = z;
    // Detects overflow of this code's own placement in the numbers of the
    // stream, not an invalid input.
    const finitePlaced: boolean =
      Math.abs(positions[index]!) < Infinity &&
      Math.abs(positions[index + 1]!) < Infinity &&
      Math.abs(positions[index + 2]!) < Infinity;
    if (!finitePlaced)
      throw new Error("mesh transform positions must remain finite");
  }

  const source: ArrayLike<number> = mesh.normals ?? [];
  const normLen: number = source.length;
  const normals: number[] | Float32Array = allocateStream(
    [mesh.normals],
    normLen,
  );
  for (let index: number = 0; index < normLen; index += 3) {
    const nx0: number = source[index]!;
    const ny0: number = source[index + 1]!;
    const nz0: number = source[index + 2]!;
    let ix: number = nx0 / scx;
    let iy: number = ny0 / scy;
    let iz: number = nz0 / scz;
    // The first condition detects overflow of this code's own inverse scale,
    // not an invalid input; the rest select the underflow recovery.
    if (
      Math.abs(ix) === Infinity ||
      Math.abs(iy) === Infinity ||
      Math.abs(iz) === Infinity ||
      (nx0 !== 0 && Math.abs(ix) < MINIMUM_NORMAL_BINARY64) ||
      (ny0 !== 0 && Math.abs(iy) < MINIMUM_NORMAL_BINARY64) ||
      (nz0 !== 0 && Math.abs(iz) < MINIMUM_NORMAL_BINARY64)
    ) {
      const recovered: IAutoMovieVector3 = inverseScaleDirection(
        { x: nx0, y: ny0, z: nz0 },
        scale,
      );
      ix = recovered.x;
      iy = recovered.y;
      iz = recovered.z;
    }
    const tx: number = 2 * (qy * iz - qz * iy);
    const ty: number = 2 * (qz * ix - qx * iz);
    const tz: number = 2 * (qx * iy - qy * ix);
    const rx: number = ix + qw * tx + (qy * tz - qz * ty);
    const ry: number = iy + qw * ty + (qz * tx - qx * tz);
    const rz: number = iz + qw * tz + (qx * ty - qy * tx);
    if (
      Math.abs(rx) < Infinity &&
      Math.abs(ry) < Infinity &&
      Math.abs(rz) < Infinity
    ) {
      const ax: number = Math.abs(rx);
      const ay: number = Math.abs(ry);
      const az: number = Math.abs(rz);
      const largest: number =
        ax >= ay ? (ax >= az ? ax : az) : ay >= az ? ay : az;
      const divisor: number = extremeScale(largest);
      const vx: number = divisor === 0 ? rx : rx / divisor;
      const vy: number = divisor === 0 ? ry : ry / divisor;
      const vz: number = divisor === 0 ? rz : rz / divisor;
      const len: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (len === 0) {
        normals[index] = 0;
        normals[index + 1] = 0;
        normals[index + 2] = 0;
        continue;
      }
      const inv: number = 1 / len;
      const fx: number = vx * inv;
      const fy: number = vy * inv;
      const fz: number = vz * inv;
      if (
        Math.abs(fx) < Infinity &&
        Math.abs(fy) < Infinity &&
        Math.abs(fz) < Infinity
      ) {
        normals[index] = fx;
        normals[index + 1] = fy;
        normals[index + 2] = fz;
        continue;
      }
    }
    const invVec: IAutoMovieVector3 = { x: ix, y: iy, z: iz };
    let turned: IAutoMovieVector3 = normalize(rotateVector(rotation, invVec));
    // Both checks detect overflow of this code's own rotation, not an invalid
    // input; the first retries from the prenormalized direction.
    if (!representableVector(turned))
      turned = normalize(rotateVector(rotation, normalize(invVec)));
    if (!representableVector(turned))
      throw new Error("mesh transform normals must remain finite");
    normals[index] = turned.x;
    normals[index + 1] = turned.y;
    normals[index + 2] = turned.z;
  }

  const mirrored: boolean =
    Math.sign(scx) * Math.sign(scy) * Math.sign(scz) < 0;
  const indices: number[] | Uint16Array | Uint32Array = triangles.slice();
  if (mirrored)
    for (let index: number = 0; index < triangles.length; index += 3) {
      indices[index + 1] = triangles[index + 2]!;
      indices[index + 2] = triangles[index + 1]!;
    }
  const result: IAutoMovieMesh = {
    positions,
    normals: mesh.normals === null ? null : normals,
    uvs: mesh.uvs === null ? null : mesh.uvs.slice(),
    ...(mesh.moreUvs === undefined
      ? {}
      : { moreUvs: mesh.moreUvs.map((
        set: number[] | Float32Array,
      ): number[] | Float32Array => set.slice()) }),
    ...(mesh.colors === undefined ? {} : { colors: mesh.colors.slice() }),
    ...(mesh.reliefWeights === undefined
      ? {}
      : { reliefWeights: mesh.reliefWeights.slice() }),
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
