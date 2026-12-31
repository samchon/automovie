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
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { rotateVector } from "../rotation/quaternion";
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

  const isIdentityRotation: boolean = qx === 0 && qy === 0 && qz === 0;
  // Precompute 3x3 rotation matrix once for all vertices and normals.
  const x2: number = qx + qx;
  const y2: number = qy + qy;
  const z2: number = qz + qz;
  const xx: number = qx * x2;
  const yy: number = qy * y2;
  const zz: number = qz * z2;
  const xy: number = qx * y2;
  const xz: number = qx * z2;
  const yz: number = qy * z2;
  const wx: number = qw * x2;
  const wy: number = qw * y2;
  const wz: number = qw * z2;
  const r00: number = 1 - (yy + zz);
  const r01: number = xy - wz;
  const r02: number = xz + wy;
  const r10: number = xy + wz;
  const r11: number = 1 - (xx + zz);
  const r12: number = yz - wx;
  const r20: number = xz - wy;
  const r21: number = yz + wx;
  const r22: number = 1 - (xx + yy);

  const srcPositions: ArrayLike<number> = mesh.positions;
  const posLen: number = srcPositions.length;
  const positions: number[] | Float32Array = allocateStream(
    [mesh.positions],
    posLen,
  );
  if (isIdentityRotation) {
    for (let index: number = 0; index < posLen; index += 3) {
      const sx: number = srcPositions[index]! * scx;
      const sy: number = srcPositions[index + 1]! * scy;
      const sz: number = srcPositions[index + 2]! * scz;
      const x: number = sx + trx;
      const y: number = sy + try_;
      const z: number = sz + trz;
      positions[index] = x;
      positions[index + 1] = y;
      positions[index + 2] = z;
      if (
        !(
          Math.abs(positions[index]!) < Infinity &&
          Math.abs(positions[index + 1]!) < Infinity &&
          Math.abs(positions[index + 2]!) < Infinity
        )
      ) {
        throw new Error("mesh transform positions must remain finite");
      }
    }
  } else {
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
      let rx: number = r00 * sx + r01 * sy + r02 * sz;
      let ry: number = r10 * sx + r11 * sy + r12 * sz;
      let rz: number = r20 * sx + r21 * sy + r22 * sz;
      if (
        !(
          Math.abs(rx) < Infinity &&
          Math.abs(ry) < Infinity &&
          Math.abs(rz) < Infinity
        )
      ) {
        const recovered: IAutoMovieVector3 = rotateVector(rotation, {
          x: sx,
          y: sy,
          z: sz,
        });
        rx = recovered.x;
        ry = recovered.y;
        rz = recovered.z;
      }
      positions[index] = rx + trx;
      positions[index + 1] = ry + try_;
      positions[index + 2] = rz + trz;
      if (
        !(
          Math.abs(positions[index]!) < Infinity &&
          Math.abs(positions[index + 1]!) < Infinity &&
          Math.abs(positions[index + 2]!) < Infinity
        )
      ) {
        throw new Error("mesh transform positions must remain finite");
      }
    }
  }

  const source: ArrayLike<number> = mesh.normals ?? [];
  const normLen: number = source.length;
  const normals: number[] | Float32Array = allocateStream(
    [mesh.normals],
    normLen,
  );
  const uniformScale: boolean = scx === scy && scy === scz;
  const uniformSign: number = scx < 0 ? -1 : 1;
  for (let index: number = 0; index < normLen; index += 3) {
    const nx0: number = source[index]!;
    const ny0: number = source[index + 1]!;
    const nz0: number = source[index + 2]!;
    let ix: number;
    let iy: number;
    let iz: number;
    if (uniformScale) {
      ix = nx0 * uniformSign;
      iy = ny0 * uniformSign;
      iz = nz0 * uniformSign;
    } else {
      ix = nx0 / scx;
      iy = ny0 / scy;
      iz = nz0 / scz;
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
    }
    const rx: number = isIdentityRotation
      ? ix
      : r00 * ix + r01 * iy + r02 * iz;
    const ry: number = isIdentityRotation
      ? iy
      : r10 * ix + r11 * iy + r12 * iz;
    const rz: number = isIdentityRotation
      ? iz
      : r20 * ix + r21 * iy + r22 * iz;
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
        normals[index] = fx === 0 ? 0 : fx;
        normals[index + 1] = fy === 0 ? 0 : fy;
        normals[index + 2] = fz === 0 ? 0 : fz;
        continue;
      }
    }
    const invVec: IAutoMovieVector3 = { x: ix, y: iy, z: iz };
    let turned: IAutoMovieVector3 = normalize(rotateVector(rotation, invVec));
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
    ...(mesh.faceRanges && { faceRanges: mesh.faceRanges.map((range) => ({ ...range })) }),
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
