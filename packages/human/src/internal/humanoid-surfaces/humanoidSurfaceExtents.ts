import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  IAutoMovieResolvedBone,
  IAutoMovieSubjectBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import { CONTACT } from "./CONTACT";
import type { IPlaced } from "./IPlaced";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const distanceVector3 = AutoMovieGeometryVector3.distance;
const dot = AutoMovieGeometryVector3.dot;

export function humanoidSurfaceExtents(
  regions: Readonly<
    Record<AutoMovieHumanoidRegion, IAutoMovieHumanSurfaces.IFrame>
  >,
  at: (bone: AutoMovieHumanoidBone) => IAutoMovieResolvedBone,
  bounds: (bone: string) => IAutoMovieSubjectBox,
): Record<AutoMovieHumanoidRegion, number> {
  const placed: IPlaced[] = Object.entries(regions).map(
    ([name, frame]: [string, IAutoMovieHumanSurfaces.IFrame]): IPlaced => {
      const bone: IAutoMovieResolvedBone = at(frame.bone);
      const frameBone: AutoMovieHumanoidBone = frame.bone;
      const origin: IAutoMovieVector3 = bone.worldPosition;
      const point: IAutoMovieVector3 = rotateVector(
        bone.worldRotation,
        frame.point,
      );
      point.x = origin.x + point.x;
      point.y = origin.y + point.y;
      point.z = origin.z + point.z;
      return {
        name: name as AutoMovieHumanoidRegion,
        bone: frameBone,
        point,
        normal: rotateVector(bone.worldRotation, frame.normal),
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
  const out: Record<AutoMovieHumanoidRegion, number> = {} as Record<
    AutoMovieHumanoidRegion,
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
      CONTACT,
      Math.min(nearest[i]! / 2, breadth / 2),
    );
  }
  return out;
}
