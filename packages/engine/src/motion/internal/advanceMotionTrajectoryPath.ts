import type { IMotionTrajectoryPathPiece } from "./IMotionTrajectoryPathPiece";
import type { IMotionTrajectoryPathPose } from "./IMotionTrajectoryPathPose";
import type { IMotionTrajectoryPathRow } from "./IMotionTrajectoryPathRow";
import { integrateMotionTrajectoryCurve } from "./integrateMotionTrajectoryCurve";
import { motionTrajectoryRatio } from "./motionTrajectoryRatio";
import { readMotionTrajectoryCurvature } from "./readMotionTrajectoryCurvature";
import { readMotionTrajectoryCurvatureRate } from "./readMotionTrajectoryCurvatureRate";
import { readMotionTrajectoryCurvatureSecond } from "./readMotionTrajectoryCurvatureSecond";

/*
 * Where a row has taken the root after a distance along it, from 0 to its
 * span. A straight and an arc are placed in closed form, as the archetype
 * trajectory placed them; a clothoid or Bloss row integrates from the start of
 * the piece holding the ground, found by bisection over its placed pieces.
 */
export function advanceMotionTrajectoryPath(
  row: IMotionTrajectoryPathRow,
  along: number,
): IMotionTrajectoryPathPose {
  // The ground covered and the height gained, in the grade's proportion; a
  // level row covers what it travels.
  const ground: number =
    row.rise === 0 ? along : gradedComponent(row.run, along, row.span);
  const height: number =
    row.rise === 0 ? row.y : row.y + gradedComponent(row.rise, along, row.span);

  // A reversed row travels opposite to the heading it faces.
  const travel: number = row.reverse ? row.heading + 180 : row.heading;
  const h: number = travel * DEGREE;
  const shape: IMotionTrajectoryPathRow["shape"] = row.shape;
  if (shape.type === "straight")
    return {
      x: row.x + ground * Math.sin(h),
      y: height,
      z: row.z + ground * Math.cos(h),
      heading: row.heading,
      curvature: 0,
      rate: 0,
      second: 0,
    };
  if (shape.type === "turn") {
    // Forward is (sin h, cos h) on (X, Z) and left is (cos h, -sin h); the
    // centre lies a radius to the turning side of the way the root travels.
    const side: number = shape.side;
    const swept: number = (side * ground) / shape.radius;
    const cx: number = row.x + side * shape.radius * Math.cos(h);
    const cz: number = row.z - side * shape.radius * Math.sin(h);
    return {
      x: cx - side * shape.radius * Math.cos(h + swept),
      y: height,
      z: cz + side * shape.radius * Math.sin(h + swept),
      heading: row.heading + swept / DEGREE,
      curvature: side / shape.radius,
      rate: 0,
      second: 0,
    };
  }

  // The piece holding the ground, then the quadrature from its start.
  const pieces: readonly IMotionTrajectoryPathPiece[] = shape.pieces;
  let low: number = 0;
  let high: number = pieces.length;
  while (high - low > 1) {
    const middle: number = (low + high) >>> 1;
    if (pieces[middle]!.ground <= ground) low = middle;
    else high = middle;
  }
  const piece: IMotionTrajectoryPathPiece = pieces[low]!;
  const end: IMotionTrajectoryPathPiece = integrateMotionTrajectoryCurve(
    shape,
    h,
    piece,
    ground,
  );
  return {
    x: end.x,
    y: height,
    z: end.z,
    heading: row.heading + (end.angle - h) / DEGREE,
    curvature: readMotionTrajectoryCurvature(shape, ground),
    rate: readMotionTrajectoryCurvatureRate(shape, ground),
    second: readMotionTrajectoryCurvatureSecond(shape, ground),
  };
}

/* Radians per degree. */
const DEGREE: number = Math.PI / 180;

/*
 * Project one component without prematurely rounding the product to zero or
 * infinity.
 */
function gradedComponent(
  component: number,
  along: number,
  span: number,
): number {
  if (component === 0 || along === 0) return 0;
  const product: number = component * along;
  const magnitude: number = Math.abs(product);
  // Below the least normal value an intermediate product loses significand bits.
  if (magnitude >= 2 ** -1022 && Math.abs(magnitude) !== Infinity)
    return product / span;
  return (
    Math.sign(component) *
    motionTrajectoryRatio(Math.abs(component), along, span)
  );
}
