import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Prepare the shortest turn from vertical to a contact normal. */
export function prepareHumanMeetingUpRotation(): (normal: IAutoMovieVector3) => IAutoMovieQuaternion {
  const flip: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareAxisAngle(
    { x: 1, y: 0, z: 0 },
  )(180);
  return (normal: IAutoMovieVector3): IAutoMovieQuaternion => {
    const n: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(normal);
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(
      { x: 0, y: 1, z: 0 },
      n,
    );
    const sine: number = AutoMovieCoreVector3.length(axis);
    if (sine === 0) return n.y > 0 ? { x: 0, y: 0, z: 0, w: 1 } : flip;
    return AutoMovieCoreQuaternion.prepareAxisAngle(axis)(
      (Math.atan2(sine, n.y) * 180) / Math.PI,
    );
  };
}
