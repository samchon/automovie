import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieRig,
  IAutoMovieRigAxis,
  IAutoMovieRigFreedom,
  IAutoMovieRigJointBall,
  IAutoMovieRigRange,
  IAutoMovieVector3,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { findRigNumber } from "../rig-pose/findRigNumber";
import { tellRigCoordinate } from "./tellRigCoordinate";
import { validateRigRows } from "./validateRigRows";

/**
 * Check the axes and the admitted values of each coordinate, which every pose reads.
 *
 * A joint that has no direction turns nothing, and a range whose bounds are exchanged admits no
 * value.
 */
export function validateRigFreedoms(
  { joints = [], channels = [] }: IAutoMovieRig,
  coordinates: readonly IAutoMovieResolvedCoordinate[],
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  joints.forEach(({ motion }, index): void => {
    const mp: string = `${path}.joints[${index}].motion`;
    if (motion.type === "ball") validateBall(motion, mp);
    else
      motion.axes.forEach((axis: IAutoMovieRigAxis, k): void => {
        const ap: string = `${mp}.axes[${k}]`;
        if (motion.axes.findIndex(({ id }) => id === axis.id) < k)
          collector.push("type", `${ap}.id`, `the axis "${axis.id}" is named twice`, axis.id);
        validateDirection(axis.direction, `${ap}.direction`);
        validateFreedom(axis, ap);
      });
  });
  channels.forEach(({ range }, index): void => {
    if (range) validateRange(range, `${path}.channels[${index}].range`);
  });

  function validateBall(ball: IAutoMovieRigJointBall, bp: string): void {
    const { axis, side, border, twistBySwing }: IAutoMovieRigJointBall = ball;
    validateDirection(axis, `${bp}.axis`);
    validateDirection(V.cross(axis, side), `${bp}.side`);
    for (const key of ["x", "y", "twist"] as const) validateFreedom(ball[key], `${bp}.${key}`);
    twistBySwing?.forEach(({ range }, k): void =>
      validateRange(range, `${bp}.twistBySwing[${k}].range`),
    );
    if (!border) return;
    validateDirection(V.cross(border.pole, border.from), `${bp}.border.from`);
    validateRigRows(border.rows.map(({ at }) => at), "at", 1, `${bp}.border.rows`, collector);
    border.rows.forEach(({ at, most }, k): void => {
      if (!(at >= 0 && at < 360))
        collector.push("range", `${bp}.border.rows[${k}].at`, "an azimuth lies from 0 to below 360 degrees", at);
      if (!(most > 0 && most <= 180))
        collector.push("range", `${bp}.border.rows[${k}].most`, "a reach lies above 0 and up to 180 degrees", most);
    });
  }

  function validateFreedom({ range, rangeBy }: IAutoMovieRigFreedom, fp: string): void {
    if (range) validateRange(range, `${fp}.range`);
    if (!rangeBy) return;
    if (findRigNumber(coordinates, rangeBy.coordinate) < 0)
      tellRigCoordinate(rangeBy.coordinate, `${fp}.rangeBy.coordinate`, collector);
    validateRigRows(rangeBy.rows.map(({ at }) => at), "at", 2, `${fp}.rangeBy.rows`, collector);
    rangeBy.rows.forEach((row, k): void => validateRange(row, `${fp}.rangeBy.rows[${k}]`));
  }

  function validateRange({ least, most }: IAutoMovieRigRange, rp: string): void {
    if (!(least <= most))
      collector.push("range", rp, `the least value must not exceed the greatest, but was [${least}, ${most}]`, {
        least,
        most,
      });
  }

  function validateDirection(direction: IAutoMovieVector3, dp: string): void {
    if (V.dot(direction, direction) === 0)
      collector.push("range", dp, "an axis needs a direction, and the one beside it must not run along it", direction);
  }
}
