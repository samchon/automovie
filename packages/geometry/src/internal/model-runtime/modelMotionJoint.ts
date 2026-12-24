import type {
  IAutoMovieAffordance,
  IAutoMovieAngleRange,
  IAutoMovieJoint,
  IAutoMovieJointLimitRange,
  IAutoMovieModelProducts,
} from "@automovie/interface";

import { couplingOf } from "../entity-preparation/couplingOf";

export function modelMotionJoint(
  joint: IAutoMovieModelProducts.IJoint,
  site?: IAutoMovieAffordance,
): IAutoMovieJoint {
  const first = joint.axes[0]!;
  if (joint.kind === "ball") {
    const second = joint.axes[1]!;
    const third = joint.axes[2]!;
    return {
      type: "spherical",
      axes: {
        flexion: first.direction,
        abduction: second.direction,
        twist: third.direction,
      },
      limit: joint.axes.every((axis) => axis.range === null)
        ? { type: "free" }
        : {
            type: "clinical",
            constraint: {
              flexion: angle(first),
              abduction: angle(second),
              twist: angle(third),
            },
          },
    };
  }
  const axis = first.direction;
  const extra = site?.follows ? { coupling: couplingOf(site.follows) } : {};
  if (!first.range && first.unit === "deg")
    return { type: "continuous", axis, ...extra };
  if (!first.range)
    throw new RangeError(`Missing travel for linear link ${joint.id}`);
  const limit: IAutoMovieJointLimitRange = {
    type: "range",
    min: first.range[0],
    max: first.range[1],
  };
  return first.unit === "m"
    ? { type: "prismatic", axis, limit, ...extra }
    : {
        type: "revolute",
        axis,
        limit,
        ...extra,
        ...(site?.beam ? { beam: site.beam } : {}),
      };
}

function angle(
  axis: IAutoMovieModelProducts.IAxis,
): IAutoMovieAngleRange | null {
  return axis.range ? { min: axis.range[0], max: axis.range[1] } : null;
}
