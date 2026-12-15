import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import type { ICourseSample } from "./ICourseSample";

/** Place prepared plane samples in world axes. */
export function prepareCourseFrame(
  across: IAutoMovieVector3,
): (
  hold: IAutoMovieVector3,
) => (sample: ICourseSample) => IAutoMovieMotionFrameSample {
  const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.identity();
  const { x, z }: IAutoMovieVector3 = across;
  return (
    hold: IAutoMovieVector3,
  ): ((sample: ICourseSample) => IAutoMovieMotionFrameSample) => {
    const { x: px, y: py, z: pz }: IAutoMovieVector3 = hold;
    return (sample: ICourseSample): IAutoMovieMotionFrameSample => ({
      transform: {
        position: {
          x: px + sample.x * x,
          y: py + sample.y,
          z: pz + sample.x * z,
        },
        rotation: { ...rotation },
      },
      velocity: { x: sample.vx * x, y: sample.vy, z: sample.vx * z },
      angularVelocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: sample.ax * x, y: sample.ay, z: sample.ax * z },
    });
  };
}
