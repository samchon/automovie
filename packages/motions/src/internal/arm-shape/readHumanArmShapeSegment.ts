import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";
import { HUMAN_ARM_SURFACE_PROBE } from "../arm-contact/surface/HUMAN_ARM_SURFACE_PROBE";
import type { HumanArmPart } from "../../posture/internal/HumanArmPart";
import type { HumanArmSegment } from "../../posture/internal/HumanArmSegment";

/*
 * The shapes an arm placed by the trajectory's coordinates (`placeHumanArm`)
 * meets: the segment each of its probes lies on, the shapes any placement of
 * the arm may come within a reach of, the arm's own colliders placed as shapes
 * another arm is read against, and one shape's outward normal and signed
 * distance.
 */
/*
 * The arm's segment a probe lies on.
 * Parameter at: The frame.
 * Parameter probe: The probe.
 * Returns: The segment: an axis sphere's by its place along the arm, a
 * collider probe's by its owner.
 */
export function readHumanArmShapeSegment(
  at: IAutoMovieMotionHumanArmGeometry.IFrame,
  probe: number,
): HumanArmPart {
  if (probe >= HUMAN_ARM_SURFACE_PROBE) {
    const owner: HumanArmSegment =
      at.surface[probe - HUMAN_ARM_SURFACE_PROBE]!.owner;
    return owner === "upper"
      ? "upperArm"
      : owner === "lower"
        ? "lowerArm"
        : "hand";
  }
  return probe < 2 ? "upperArm" : probe < 6 ? "lowerArm" : "hand";
}
