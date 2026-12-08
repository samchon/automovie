import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanColliders,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanColliderPlacementPlaced } from "./IHumanColliderPlacementPlaced";

/**
 * One ordered numerical placement serves both full and fixed-demand readers.
 * Parameter segments: The neutral segments, in their order.
 * Returns: The reader of the placed segments from posed bones, a segment whose
 * bone is absent left out.
 */
export function prepareHumanColliderPlacementPlace<Prepared = undefined>(
  segments: readonly IAutoMovieMotionHumanColliders.ISegment[],
  prepare?: (
    segment: IAutoMovieMotionHumanColliders.ISegment,
    place: number,
  ) => Prepared,
): (
  bones: IAutoMovieResolvedBones,
) => IHumanColliderPlacementPlaced<Prepared>[] {
  const indexed: readonly IPreparedSegment<Prepared>[] = segments.map(
    (
      segment: IAutoMovieMotionHumanColliders.ISegment,
      place: number,
    ): IPreparedSegment<Prepared> => ({
      segment,
      index: AutoMovieEngineBoneIndex[segment.bone as AutoMovieHumanoidBone],
      prepared: prepare?.(segment, place) as Prepared,
      ox: segment.offset.x,
      oy: segment.offset.y,
      oz: segment.offset.z,
      rx: segment.rotation.x,
      ry: segment.rotation.y,
      rz: segment.rotation.z,
      rw: segment.rotation.w,
      shapes: segment.shapes,
    }),
  );
  const count: number = indexed.length;
  return (
    bones: IAutoMovieResolvedBones,
  ): IHumanColliderPlacementPlaced<Prepared>[] => {
    const out: IHumanColliderPlacementPlaced<Prepared>[] = [];
    for (let i: number = 0; i < count; ++i) {
      const entry: IPreparedSegment<Prepared> = indexed[i]!;
      const posed: IAutoMovieResolvedBone | undefined = bones[entry.index];
      if (posed === undefined) continue;

      const origin: IAutoMovieVector3 = posed.worldPosition;
      const q: IAutoMovieQuaternion = posed.worldRotation;
      const qx: number = q.x;
      const qy: number = q.y;
      const qz: number = q.z;
      const qw: number = q.w;
      const ox: number = entry.ox;
      const oy: number = entry.oy;
      const oz: number = entry.oz;
      // Inline exact unit-quaternion vector rotation (matching readRotatedVector)
      // with fallback on overflow, keeping origin-plus-offset order.
      const tx: number = 2 * (qy * oz - qz * oy);
      const ty: number = 2 * (qz * ox - qx * oz);
      const tz: number = 2 * (qx * oy - qy * ox);
      let dx: number = ox + qw * tx + (qy * tz - qz * ty);
      let dy: number = oy + qw * ty + (qz * tx - qx * tz);
      let dz: number = oz + qw * tz + (qx * ty - qy * tx);
      if (
        !(
          Math.abs(dx) < Infinity &&
          Math.abs(dy) < Infinity &&
          Math.abs(dz) < Infinity
        )
      ) {
        const rotated: IAutoMovieVector3 =
          AutoMovieEngineQuaternion.rotateVector(q, entry.segment.offset);
        dx = rotated.x;
        dy = rotated.y;
        dz = rotated.z;
      }
      const rx: number = entry.rx;
      const ry: number = entry.ry;
      const rz: number = entry.rz;
      const rw: number = entry.rw;
      out.push({
        bone: posed.bone,
        pose: {
          position: {
            x: origin.x + dx,
            y: origin.y + dy,
            z: origin.z + dz,
          },
          rotation: {
            x: qw * rx + qx * rw + qy * rz - qz * ry,
            y: qw * ry - qx * rz + qy * rw + qz * rx,
            z: qw * rz + qx * ry - qy * rx + qz * rw,
            w: qw * rw - qx * rx - qy * ry - qz * rz,
          },
        },
        shapes: entry.shapes,
        prepared: entry.prepared,
      });
    }
    return out;
  };
}

interface IPreparedSegment<Prepared> {
  readonly segment: IAutoMovieMotionHumanColliders.ISegment;
  readonly index: number;
  readonly prepared: Prepared;
  readonly ox: number;
  readonly oy: number;
  readonly oz: number;
  readonly rx: number;
  readonly ry: number;
  readonly rz: number;
  readonly rw: number;
  readonly shapes: IAutoMovieMotionHumanColliders.ISegment["shapes"];
}
