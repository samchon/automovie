import type {
  IAutoMovieCompilerMotion,
  IAutoMovieMotionInterval,
  IAutoMoviePerformanceReader,
  IAutoMoviePhysicalShapeCapsule,
} from "@automovie/interface";

import type { IMotionCaptureCase } from "../../internal/IMotionCaptureCase";
import { everydayVerdicts } from "./everydayVerdicts";

/**
 * Read the displayed upper arm, forearm and palm against the person and the
 * glass at twice the film rate and at exact grasp keys. The reader must retain
 * the actor's shapes and keypoints. Closing digits have their own gap verdict.
 */
export function handlingGraspClearance(
  motion: IAutoMovieCompilerMotion,
  performance: IAutoMoviePerformanceReader,
  shape: IAutoMoviePhysicalShapeCapsule,
  interval: IAutoMovieMotionInterval,
  instants: readonly number[],
): IMotionCaptureCase.IVerdict[] {
  const depths = motion.audit.penetration(performance, {
    subject: "a",
    bones: ["rightUpperArm", "rightLowerArm", "rightHand"],
    prop: "bottle",
    shape,
    interval,
    rate: { numerator: 48, denominator: 1 },
    instants,
  });
  if (!depths.success)
    throw new AggregateError(depths.errors, "Cannot measure grasp clearance.");
  // Keep the capture's existing FILM_SELF and FILM_RIGID bounds in metres.
  return [
    everydayVerdicts.within("grasp arm against the body", depths.value.self, 0.01, "mm"),
    everydayVerdicts.within("grasp arm against the glass", depths.value.rigid, 0.002, "mm"),
  ];
}
