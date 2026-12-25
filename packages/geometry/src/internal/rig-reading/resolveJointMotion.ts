import type {
  IAutoMovieModelProducts,
  IAutoMovieRigAxis,
  IAutoMovieRigJointMotion,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";

/**
 * Convert ordered child-to-parent model joint axes into rig joint motion, upgrading a
 * 3-axis joint whose middle axis reaches `GIMBAL_THRESHOLD_DEG` (85 degrees) into a
 * singularity-free ball joint with handedness-corrected second swing bounds.
 *
 * Locked zero-range axes (`[0, 0]`) are omitted unless a single axis is coupled. At 85
 * degrees the gimbal magnification `1 / cos(85 deg)` reaches ~11.5x, so 3-axis joints
 * exceeding that middle-angle range convert to a swing-twist ball joint.
 *
 * @param axes Model joint axes ordered from child to parent.
 * @param coupled Whether a coupling references the joint.
 */
export function resolveJointMotion(
  axes: readonly IAutoMovieModelProducts.IAxis[],
  coupled: boolean = false,
): IAutoMovieRigJointMotion {
  const open: readonly IAutoMovieModelProducts.IAxis[] =
    coupled && axes.length === 1
      ? axes
      : axes.filter(
          (axis: IAutoMovieModelProducts.IAxis): boolean =>
            axis.range === null || axis.range[0] !== 0 || axis.range[1] !== 0,
        );
  if (open.length === 3) {
    const [side, middle, twist] = open as [
      IAutoMovieModelProducts.IAxis,
      IAutoMovieModelProducts.IAxis,
      IAutoMovieModelProducts.IAxis,
    ];
    if (
      middle.range === null ||
      middle.range[0] <= -GIMBAL_THRESHOLD_DEG ||
      middle.range[1] >= GIMBAL_THRESHOLD_DEG
    ) {
      const across: number = AutoMovieGeometryVector3.dot(
        middle.direction,
        AutoMovieGeometryVector3.cross(twist.direction, side.direction),
      );
      const range: IAutoMovieRigRange | null = rangeOf(middle);
      return {
        type: "ball",
        axis: twist.direction,
        side: side.direction,
        x: { range: rangeOf(side), rest: 0 },
        y: {
          range:
            range === null || across >= 0
              ? range
              : { least: -range.most, most: -range.least },
          rest: 0,
        },
        twist: { range: rangeOf(twist), rest: 0 },
      };
    }
  }
  return {
    type: "axes",
    axes: [...open].reverse().map(
      (axis: IAutoMovieModelProducts.IAxis): IAutoMovieRigAxis => ({
        id: axis.channel,
        motion: axis.unit === "deg" ? "turn" : "slide",
        direction: axis.direction,
        range: rangeOf(axis),
        rest: 0,
      }),
    ),
  };
}

function rangeOf(
  axis: IAutoMovieModelProducts.IAxis,
): IAutoMovieRigRange | null {
  if (
    axis.range === null ||
    (axis.range[0] === -Infinity && axis.range[1] === Infinity)
  )
    return null;
  return { least: axis.range[0], most: axis.range[1] };
}

/** Middle-axis angle beyond which a 3-axis Euler chain converts to a ball joint, degrees (`1/cos(85 deg) ≈ 11.5`). */
const GIMBAL_THRESHOLD_DEG: number = 85;
