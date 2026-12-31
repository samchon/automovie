import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieStagingBodyStart } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { listLedCoordinates } from "../rig-asking/listLedCoordinates";
import type { IClipPose } from "./IClipPose";
import type { IClipPoseRate } from "./IClipPoseRate";
import type { nameRigCoordinate } from "./nameRigCoordinate";

/**
 * How the body begins: the first pose with its rates.
 *
 * A start states the speed of the root in world axes. In another frame than the world
 * these are not known here, and the way of the root alone states it.
 */
export function startClipBody(
  { rig, map }: AutoMovieKinematicsClipFitting.IProps,
  { root, values }: IClipPose,
  rate: IClipPoseRate,
  pace: number,
  coordinateName: ReturnType<typeof nameRigCoordinate>,
  leaders: ReturnType<typeof listLedCoordinates>,
): IAutoMovieStagingBodyStart {
  const followers: ReadonlySet<number> = new Set(
    leaders.map(({ follower }) => follower),
  );
  return {
    in: map.place.in,
    place: { position: vectorAt(root, 0), rotation: quaternionAt(root, 3) },
    values: rig.coordinates.flatMap(({ rest }, coordinate) => {
      const value: number = values[coordinate]!;
      const speed: number = rate.values[coordinate]! / pace;
      if (followers.has(coordinate) || (value === rest && speed === 0))
        return [];
      return [{ ...coordinateName(coordinate), value, rate: speed }];
    }),
    ...(map.place.in.type === "world" && {
      velocity: {
        linear: AutoMovieGeometryVector3.scale(vectorAt(rate.travel, 0), 1 / pace),
        angular: AutoMovieGeometryVector3.scale(vectorAt(rate.turning, 0), AutoMovieGeometryMath.degrees(1) / pace),
      },
    }),
  };
}
