import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMovieRestFrame,
} from "@automovie/interface";

import { prepareToClinicalAngle } from "../../joint-rom/prepareToClinicalAngle";
import { swingConeAngle } from "../../joint-rom/swingConeAngle";
import { prepareNearestAngleAlias } from "../../rotation/rotationOperations";

/**
 * Prepare the test of one clinical reading.
 *
 * Frame, interval and swing cone are tested in the same order.
 */
export function prepareAdmits(
  constraint: IAutoMovieJointConstraint,
  frame: IAutoMovieRestFrame | undefined,
  free: boolean,
  abduction: IAutoMovieAngleRange,
): (f: number, rigAbduction: number) => boolean {
  const clinical: (rig: number | null) => number | null =
    prepareToClinicalAngle(frame?.abduction);
  const alias: (angle: number) => number =
    prepareNearestAngleAlias(abduction);
  return (f: number, rigAbduction: number): boolean => {
    const a: number = alias(clinical(rigAbduction)!);
    return (
      a >= abduction.min &&
      a <= abduction.max &&
      (free ||
        typeof constraint.swingDeg !== "number" ||
        swingConeAngle(f, a) <= constraint.swingDeg)
    );
  };
}
