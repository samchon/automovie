import type { IAutoMovieMotionHumanProp } from "@automovie/interface";

import type { IRigidCarrier } from "./IRigidCarrier";
import type { IRigidCarrierAdaptable } from "./IRigidCarrierAdaptable";
import type { IRigidCarrierSample } from "./IRigidCarrierSample";
import type { RigidCarrierPoint } from "./RigidCarrierPoint";

export function adaptRigidCarrier(
  prop: IAutoMovieMotionHumanProp,
  model: object,
  motion?: ((t: number) => unknown) & IRigidCarrier,
  point?: RigidCarrierPoint,
): IAutoMovieMotionHumanProp & IRigidCarrierAdaptable {
  const sample: IRigidCarrierSample | undefined = motion?.sample;
  return sample !== undefined &&
    sample.motion === motion &&
    sample.model === model &&
    sample.point === point
    ? {
        ...prop,
        adapted: Object.freeze({
          motion: prop.motion,
          point: prop.point,
          holds: sample.holds,
          playback: sample.playback,
        }),
      }
    : prop;
}
