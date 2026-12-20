import type {
  IAutoMovieMotionPlayback,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IRigidCarrierBinding } from "./IRigidCarrierBinding";
import type { IRigidCarrierHold } from "./IRigidCarrierHold";
import type { IRigidCarrierRead } from "./IRigidCarrierRead";
import type { IRigidCarrierSample } from "./IRigidCarrierSample";
import type { RigidCarrierMotion } from "./RigidCarrierMotion";
import type { RigidCarrierPoint } from "./RigidCarrierPoint";

export function bindRigidCarrier(
  model: object,
  motion: RigidCarrierMotion,
  point: RigidCarrierPoint,
  holds: readonly IRigidCarrierHold[],
  playback?: IAutoMovieMotionPlayback<IRigidCarrierRead>,
): IRigidCarrierBinding {
  const read: RigidCarrierMotion = (t: number): IAutoMovieRigidTransform => motion(
    t,
  );
  const sample: IRigidCarrierSample = Object.freeze({
    motion: read,
    model,
    point,
    playback,
    holds: Object.freeze(
      holds.map((hold: IRigidCarrierHold): IRigidCarrierHold =>
        Object.freeze({ ...hold }),
      ),
    ),
  });
  return {
    motion: Object.defineProperty(read, "sample", { value: sample }),
    point,
  };
}
