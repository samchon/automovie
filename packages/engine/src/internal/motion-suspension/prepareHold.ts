import type {
  IAutoMovieMotionSuspension,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Return a fresh copy of a fixed chassis-local offset with each read. */
export function prepareHold(
  sample: IAutoMovieMotionSuspension.ISample,
): () => IAutoMovieMotionSuspension.ISample {
  const { pitch, roll, heave, offset } = sample;
  const translation: IAutoMovieVector3 = { ...offset.translation };
  const rotation: IAutoMovieQuaternion = { ...offset.rotation };
  const scale: IAutoMovieVector3 = { ...offset.scale };
  return (): IAutoMovieMotionSuspension.ISample => ({
    pitch,
    roll,
    heave,
    offset: {
      translation: { ...translation },
      rotation: { ...rotation },
      scale: { ...scale },
    },
  });
}
