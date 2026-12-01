import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAngleRange,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";
import { readHumanBone } from "../../body/internal/readHumanBone";
import { HUMAN_TOUCH_ARM_REFERENCE_MARGIN } from "./HUMAN_TOUCH_ARM_REFERENCE_MARGIN";

/*
 * Keep the fitted forearm twist inside its anatomical range. All other angles
 * come directly from the selected arm's actual fit, in degrees.
 * Parameter body: Body supplying the chosen side's lower-arm twist constraint.
 * Parameter side: The fitted arm's side.
 * Parameter solved: Upper and lower arm joint angles of the actual unreferred
 * fit.
 * Returns: The original angles for a missing or narrow range, or a reference
 * with only its forearm twist bounded.
 */
export function humanTouchArmReferenceBoundedReference(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  solved: IAutoMovieHumanLimbReference,
): IAutoMovieHumanLimbReference {
  // A law does not ask a joint at the end of its range: the forearm's
  // twist is kept `MARGIN` degrees inside the forearm's own range.
  const range: IAutoMovieAngleRange | null =
    AutoMovieEngineKinematics.getConstraint(
      `${side}LowerArm`,
      readHumanBone(body, `${side}LowerArm`)?.constraint ?? null,
    )?.twist ?? null;
  if (range === null || range.max - range.min <= 2 * HUMAN_TOUCH_ARM_REFERENCE_MARGIN) return solved;
  return {
    ...solved,
    lower: [
      solved.lower[0],
      solved.lower[1],
      Math.min(
        range.max - HUMAN_TOUCH_ARM_REFERENCE_MARGIN,
        Math.max(range.min + HUMAN_TOUCH_ARM_REFERENCE_MARGIN, solved.lower[2]),
      ),
    ],
  };
}
