import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Move a cylinder's slide origin to the selected point in the hand's frame. */
export function gripSlide(
  freedom: IAutoMovieMotionContactFreedom | undefined,
  shift: number,
  hand: IAutoMovieQuaternion,
  site: IAutoMovieRigidTransform,
): IAutoMovieMotionContactFreedom | undefined {
  if (shift === 0 || freedom?.type !== "cylinder" || freedom.slide === undefined)
    return freedom;
  const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    site.rotation,
    { x: 1, y: 0, z: 0 },
  );
  const direction: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    hand,
    freedom.axis,
  );
  const travel: number =
    AutoMovieEngineVector3.dot(axis, direction) >= 0 ? shift : -shift;
  return {
    ...freedom,
    slide: {
      back: Math.max(0, freedom.slide.back + travel),
      ahead: Math.max(0, freedom.slide.ahead - travel),
    },
  };
}
