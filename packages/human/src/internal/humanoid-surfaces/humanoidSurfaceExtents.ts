import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanoidSurfaceFrame } from "./IHumanoidSurfaceFrame";
import { HUMANOID_SKIN_GIVE } from "./HUMANOID_SKIN_GIVE";
import type { IPlaced } from "./IPlaced";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const distanceVector3 = AutoMovieGeometryVector3.distance;
const dot = AutoMovieGeometryVector3.dot;

/**
 * Radius about the point of each region that still belongs to it, metres: half the way to the
 * nearest one that faces alike and half of the thinnest breadth of the bone, and no less than
 * pressed skin gives.
 */
export function humanoidSurfaceExtents(
  regions: Readonly<
    Record<string, IHumanoidSurfaceFrame>
  >,
  at: (bone: string) => IAutoMovieRigidTransform,
  bounds: (bone: string) => IAutoMovieSubjectBox,
): Record<string, number> {
  const placed: IPlaced[] = Object.entries(regions).map(
    ([name, frame]: [string, IHumanoidSurfaceFrame]): IPlaced => {
      const bone: IAutoMovieRigidTransform = at(frame.bone);
      const frameBone: string = frame.bone;
      const origin: IAutoMovieVector3 = bone.position;
      const point: IAutoMovieVector3 = rotateVector(
        bone.rotation,
        frame.point,
      );
      point.x = origin.x + point.x;
      point.y = origin.y + point.y;
      point.z = origin.z + point.z;
      return {
        name,
        bone: frameBone,
        point,
        normal: rotateVector(bone.rotation, frame.normal),
      };
    },
  );
  const nearest: number[] = new Array<number>(placed.length).fill(Infinity);
  for (let i: number = 0; i < placed.length; i++) {
    const region: IPlaced = placed[i]!;
    for (let j: number = i + 1; j < placed.length; j++) {
      const other: IPlaced = placed[j]!;
      if (
        other.name !== region.name &&
        dot(other.normal, region.normal) > 0
      ) {
        const distance: number = distanceVector3(other.point, region.point);
        nearest[i] = Math.min(nearest[i]!, distance);
        nearest[j] = Math.min(nearest[j]!, distance);
      }
    }
  }
  const out: Record<string, number> = {} as Record<
    string,
    number
  >;
  for (let i: number = 0; i < placed.length; i++) {
    const region: IPlaced = placed[i]!;
    const box: IAutoMovieSubjectBox = bounds(
      region.bone,
    );
    const breadth: number = Math.min(
      box.max.x - box.min.x,
      box.max.y - box.min.y,
      box.max.z - box.min.z,
    );
    out[region.name] = Math.max(
      HUMANOID_SKIN_GIVE,
      Math.min(nearest[i]! / 2, breadth / 2),
    );
  }
  return out;
}
