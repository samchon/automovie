import type { IMotionTrajectoryPathPiece } from "./IMotionTrajectoryPathPiece";
import type { IMotionTrajectoryPathPose } from "./IMotionTrajectoryPathPose";
import type { IMotionTrajectoryPathRow } from "./IMotionTrajectoryPathRow";
import { motionTrajectoryRatio } from "./motionTrajectoryRatio";
import { prepareIntegrateMotionTrajectoryCurve } from "./prepareIntegrateMotionTrajectoryCurve";
import { prepareMotionTrajectoryCurvature } from "./prepareMotionTrajectoryCurvature";
import { prepareMotionTrajectoryCurvatureRate } from "./prepareMotionTrajectoryCurvatureRate";
import { prepareMotionTrajectoryCurvatureSecond } from "./prepareMotionTrajectoryCurvatureSecond";
import { AutoMovieEngineKeyframeSearch } from "../../../math/AutoMovieEngineKeyframeSearch";

/**
 * A reader of where a row has taken the root after a distance along it, from 0
 * to its span. A straight and an arc are placed in closed form, as the
 * archetype trajectory placed them; a clothoid or Bloss row integrates from the
 * start of the piece holding the ground, found by bisection over its placed
 * pieces.
 */
export function prepareAdvanceMotionTrajectoryPath(
  row: Omit<IMotionTrajectoryPathRow, "advance">,
): (along: number) => IMotionTrajectoryPathPose {
  // The ground covered and the height gained, in the grade's proportion; a
  // level row covers what it travels.
  const groundAt: (along: number) => number =
    row.rise === 0
      ? (along: number): number => along
      : prepareGradedComponent(row.run, row.span);
  const raised: (along: number) => number = prepareGradedComponent(
    row.rise,
    row.span,
  );
  const heightAt: (along: number) => number =
    row.rise === 0
      ? (): number => row.y
      : (along: number): number => row.y + raised(along);

  // A reversed row travels opposite to the heading it faces.
  const travel: number = row.reverse ? row.heading + 180 : row.heading;
  const h: number = travel * DEGREE;
  const shape: IMotionTrajectoryPathRow["shape"] = row.shape;
  if (shape.type === "straight") {
    const sine: number = Math.sin(h);
    const cosine: number = Math.cos(h);
    return (along: number): IMotionTrajectoryPathPose => {
      const ground: number = groundAt(along);
      return {
        x: row.x + ground * sine,
        y: heightAt(along),
        z: row.z + ground * cosine,
        heading: row.heading,
        curvature: 0,
        rate: 0,
        second: 0,
      };
    };
  }
  if (shape.type === "turn") {
    // Forward is (sin h, cos h) on (X, Z) and left is (cos h, -sin h); the
    // centre lies a radius to the turning side of the way the root travels.
    const side: number = shape.side;
    const arm: number = side * shape.radius;
    const cx: number = row.x + arm * Math.cos(h);
    const cz: number = row.z - arm * Math.sin(h);
    const curvature: number = side / shape.radius;
    return (along: number): IMotionTrajectoryPathPose => {
      const swept: number = (side * groundAt(along)) / shape.radius;
      return {
        x: cx - arm * Math.cos(h + swept),
        y: heightAt(along),
        z: cz + arm * Math.sin(h + swept),
        heading: row.heading + swept / DEGREE,
        curvature,
        rate: 0,
        second: 0,
      };
    };
  }

  // The piece holding the ground, then the quadrature from its start.
  const pieces: readonly IMotionTrajectoryPathPiece[] = shape.pieces;
  const locate: (ground: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      pieces.length + 1,
      (index: number): number => pieces[index]!.ground,
      "next",
    );
  const prepareFrom: (
    piece: IMotionTrajectoryPathPiece,
  ) => (ground: number) => IMotionTrajectoryPathPiece =
    prepareIntegrateMotionTrajectoryCurve(shape, h);
  const placed: readonly ((ground: number) => IMotionTrajectoryPathPiece)[] =
    pieces.map(
      (
        piece: IMotionTrajectoryPathPiece,
      ): ((ground: number) => IMotionTrajectoryPathPiece) => prepareFrom(piece),
    );
  const curvature: (ground: number) => number =
    prepareMotionTrajectoryCurvature(shape);
  const rate: (ground: number) => number =
    prepareMotionTrajectoryCurvatureRate(shape);
  const second: (ground: number) => number =
    prepareMotionTrajectoryCurvatureSecond(shape);
  return (along: number): IMotionTrajectoryPathPose => {
    const ground: number = groundAt(along);
    const end: IMotionTrajectoryPathPiece = placed[locate(ground)]!(ground);
    return {
      x: end.x,
      y: heightAt(along),
      z: end.z,
      heading: row.heading + (end.angle - h) / DEGREE,
      curvature: curvature(ground),
      rate: rate(ground),
      second: second(ground),
    };
  };
}

/** Radians per degree. */
const DEGREE: number = Math.PI / 180;

/**
 * Project one component without prematurely rounding the product to zero or
 * infinity.
 */
function prepareGradedComponent(
  component: number,
  span: number,
): (along: number) => number {
  if (component === 0) return (): number => 0;
  const size: number = Math.abs(component);
  const sign: number = Math.sign(component);
  return (along: number): number => {
    if (along === 0) return 0;
    const product: number = component * along;
    const magnitude: number = Math.abs(product);
    // Below the least normal value an intermediate product loses significand bits.
    if (magnitude >= 2 ** -1022 && Math.abs(magnitude) !== Infinity)
      return product / span;
    return sign * motionTrajectoryRatio(size, along, span);
  };
}
