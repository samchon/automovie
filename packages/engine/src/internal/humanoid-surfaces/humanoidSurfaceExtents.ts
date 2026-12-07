import type { AutoMovieHumanoidBone, AutoMovieHumanoidRegion, IAutoMovieHumanoidSurfaceExtents, IAutoMovieHumanoidSurfaces, IAutoMovieResolvedBone, IAutoMovieVector3 } from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion";
import { distance as distanceVector3, dot } from "../vectors/vector3";
import { CONTACT } from "./CONTACT";
import type { IPlaced } from "./IPlaced";

export function humanoidSurfaceExtents(
  regions: Readonly<
    Record<AutoMovieHumanoidRegion, IAutoMovieHumanoidSurfaces.IFrame>
  >,
  at: (bone: AutoMovieHumanoidBone) => IAutoMovieResolvedBone,
  bounds: IAutoMovieHumanoidSurfaceExtents.ReadBounds,
): Record<AutoMovieHumanoidRegion, number> {
  const placed: IPlaced[] = Object.entries(regions).map(
    ([name, frame]: [string, IAutoMovieHumanoidSurfaces.IFrame]): IPlaced => {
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
        normal: rotateVector(
          bone.worldRotation,
          frame.normal,
        ),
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
        const distance: number = distanceVector3(
          other.point,
          region.point,
        );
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
    const box: IAutoMovieHumanoidSurfaceExtents.IReadBoundsResult = bounds(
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
