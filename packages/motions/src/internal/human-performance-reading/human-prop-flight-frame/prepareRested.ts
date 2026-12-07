import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IRested } from "./IRested";
import { prepareStruckFrame } from "./prepareStruckFrame";

/**
 * Where a prop rests after a contact, riding what it struck.
 */
export function prepareRested(
  self: IHumanPerformanceState,
  { struck, offset }: IAutoMovieMotionHumanPropFlight.IContact,
): IRested {
  const carrier: ReturnType<typeof prepareStruckFrame> = prepareStruckFrame(
    self,
    struck,
  );
  return {
    rotation: offset.rotation,
    frame: (t: number): IAutoMovieRigidTransform => {
      const placed: IAutoMovieRigidTransform | undefined = carrier(t);
      return placed === undefined
        ? offset
        : AutoMovieEngineRigidTransform.prepareCompose(placed)(offset);
    },
  };
}
