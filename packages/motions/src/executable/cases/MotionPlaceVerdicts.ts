import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanTargetGridGrid,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../internal/IMotionCaptureCase";

/*
 * Checks that a captured point is at the place a law names.
 *
 * The compiler does not yet expose a public target-grid nearest-cell readback
 * observation; report the gap explicitly instead of reconstructing grid math
 * locally in the consumer.
 */
export namespace MotionPlaceVerdicts {
  export function at(
    name: string,
    _side: AutoMovieHumanSide,
    expected: IAutoMovieMotionHumanTargetGridGrid,
  ): IMotionCaptureCase.IVerdict {
    return {
      name,
      passed: false,
      detail: `Unsupported compiler observation: target-grid nearest-cell readback for ${expected.height}/${expected.lateral}/${expected.distance} is not exposed on IAutoMovieCompilerMotion.`,
    };
  }
}
