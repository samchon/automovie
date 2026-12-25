import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieModelProducts,
  IAutoMovieRigAxis,
  IAutoMovieRigJointMotion,
  IAutoMovieRigRange,
} from "@automovie/interface";

/**
 * How a joint of a model moves its link.
 *
 * The product lists the axes from the child to the parent, so they are turned
 * about. A coordinate that is held at 0 is left out, unless it is the only one of a joint
 * that a coupling names.
 *
 * Three turns in a row lose a direction where the middle one reaches 90 degrees.
 * At 85 a degree of the lost direction costs `1 / cos 85` = 11.5 degrees of the two
 * others. A middle turn that goes so far makes a ball instead, whose axis is the
 * twist and whose side is the first swing.
 *
 * @param coupled Whether a coupling names the joint.
 */
export function jointMotion(
  axes: readonly IAutoMovieModelProducts.IAxis[],
  coupled: boolean = false,
): IAutoMovieRigJointMotion {
  const open: readonly IAutoMovieModelProducts.IAxis[] = coupled && axes.length === 1
    ? axes
    : axes.filter(
        (axis) => axis.range === null || axis.range[0] !== 0 || axis.range[1] !== 0,
      );
  if (open.length === 3) {
    const [side, middle, twist] = open as [
      IAutoMovieModelProducts.IAxis,
      IAutoMovieModelProducts.IAxis,
      IAutoMovieModelProducts.IAxis,
    ];
    if (
      middle.range === null ||
      middle.range[0] <= -85 ||
      middle.range[1] >= 85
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
          range: range === null || across >= 0
            ? range
            : { least: 0 - range.most, most: 0 - range.least },
          rest: 0,
        },
        twist: { range: rangeOf(twist), rest: 0 },
      };
    }
  }
  return {
    type: "axes",
    axes: [...open].reverse().map(
      (axis): IAutoMovieRigAxis => ({
        id: axis.channel,
        motion: axis.unit === "deg" ? "turn" : "slide",
        direction: axis.direction,
        range: rangeOf(axis),
        rest: 0,
      }),
    ),
  };

  function rangeOf(
    axis: IAutoMovieModelProducts.IAxis,
  ): IAutoMovieRigRange | null {
    // A supplied rig writes a joint without bounds as an infinite range.
    if (
      axis.range === null ||
      (axis.range[0] === -Infinity &&
      axis.range[1] === Infinity)
    )
      return null;
    return { least: axis.range[0], most: axis.range[1] };
  }
}
