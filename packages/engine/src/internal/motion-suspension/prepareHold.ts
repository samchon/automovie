import type { IAutoMovieMotionSuspension } from "@automovie/interface";

/** Return a fresh copy of a fixed chassis-local offset with each read. */
export function prepareHold(
  sample: IAutoMovieMotionSuspension.ISample,
): () => IAutoMovieMotionSuspension.ISample {
  const { pitch, roll, heave, offset } = sample;
  return (): IAutoMovieMotionSuspension.ISample => ({
    pitch,
    roll,
    heave,
    offset: {
      translation: { ...offset.translation },
      rotation: { ...offset.rotation },
      scale: { ...offset.scale },
    },
  });
}
