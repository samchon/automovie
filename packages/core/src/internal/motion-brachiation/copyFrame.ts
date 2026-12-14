import type { IAutoMovieMotionFrameSample } from "@automovie/interface";

/** Return a fresh frame from a prepared endpoint. */
export function copyFrame(
  sample: IAutoMovieMotionFrameSample,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: { ...sample.transform.position },
      rotation: { ...sample.transform.rotation },
    },
    velocity: { ...sample.velocity },
    angularVelocity: { ...sample.angularVelocity },
    acceleration: { ...sample.acceleration },
  };
}
