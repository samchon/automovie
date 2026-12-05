import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { BICYCLE_ORIENTATION_AXES } from "./BICYCLE_ORIENTATION_AXES";
import { BICYCLE_STOP_TOLERANCE } from "./BICYCLE_STOP_TOLERANCE";

/**
 * Prepare whether the bicycle still stands as it stopped: its frame's place
 * and two axes, and both pedals, within `STILL` of the stop.
 * Parameter stopped: The frame at the stop.
 * Parameter from: The pedals at the stop.
 * Returns: The reader of whether nothing has moved, from the frame now and
 * the pedals now; a missing pedal is not still.
 */
export function prepareStoppedBicycle(
  stopped: IAutoMovieRigidTransform,
  from: Readonly<Record<AutoMovieHumanSide, IAutoMovieVector3>>,
): (
  frame: IAutoMovieRigidTransform,
  now: Readonly<Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>>,
) => boolean {
  const axes: readonly IHumanBikeTransferLineAxis[] = BICYCLE_ORIENTATION_AXES.map(
    (axis: IAutoMovieVector3): IHumanBikeTransferLineAxis => ({
      axis,
      stopped: AutoMovieEngineQuaternion.rotateVector(stopped.rotation, axis),
    }),
  );
  const near = (
    pedal: IAutoMovieVector3 | undefined,
    at: IAutoMovieVector3,
  ): boolean =>
    pedal !== undefined &&
    AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(pedal, at)) <=
      BICYCLE_STOP_TOLERANCE;
  return (
    frame: IAutoMovieRigidTransform,
    now: Readonly<Partial<Record<AutoMovieHumanSide, IAutoMovieVector3>>>,
  ): boolean =>
    AutoMovieEngineVector3.length(AutoMovieEngineVector3.subtract(frame.position, stopped.position)) <=
      BICYCLE_STOP_TOLERANCE &&
    axes.every(
      ({ axis, stopped: held }: IHumanBikeTransferLineAxis): boolean =>
        AutoMovieEngineVector3.length(
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineQuaternion.rotateVector(frame.rotation, axis),
            held,
          ),
        ) <= BICYCLE_STOP_TOLERANCE,
    ) &&
    near(now.left, from.left) &&
    near(now.right, from.right);
}

/**
 * An axis of the frame and where the stopped frame turns it.
 */
interface IHumanBikeTransferLineAxis {
  axis: IAutoMovieVector3;
  stopped: IAutoMovieVector3;
}
