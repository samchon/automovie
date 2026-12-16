import { SHAPE_COMPONENTS } from "../accessor/SHAPE_COMPONENTS";
import type { IValidateMotionOutputProps } from "./IValidateMotionOutputProps";
import { MOTION_OUTPUT_TYPES } from "./MOTION_OUTPUT_TYPES";

/** Check output arity and unit rotation values at each authored key. */
export function validateMotionOutput(props: IValidateMotionOutputProps): void {
  const factor: number = props.interpolation === "cubicspline" ? 3 : 1;
  const width: number | null =
    props.targetPath === "weights"
      ? null
      : SHAPE_COMPONENTS[MOTION_OUTPUT_TYPES[props.targetPath]]!;
  const group: number = props.keyframes * factor;
  if (
    group === 0 ||
    (width === null
      ? props.values.length === 0 || props.values.length % group !== 0
      : props.values.length !== group * width)
  )
    throw new Error(
      `${props.path} does not match the ${props.targetPath} keyframe arity.`,
    );
  if (props.targetPath !== "rotation") return;
  for (let frame: number = 0; frame < props.keyframes; ++frame) {
    // A cubic-spline keyframe stores in-tangent, value, out-tangent; only the
    // value must be a unit quaternion.
    const at: number =
      (props.interpolation === "cubicspline" ? frame * 3 + 1 : frame) * 4;
    const magnitude: number = Math.hypot(
      props.values[at]!,
      props.values[at + 1]!,
      props.values[at + 2]!,
      props.values[at + 3]!,
    );
    if (Math.abs(magnitude - 1) > 1e-4)
      throw new Error(`${props.path} contains a non-unit rotation keyframe.`);
  }
}
