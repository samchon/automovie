import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { IMotionTrajectoryPath } from "./IMotionTrajectoryPath";
import type { IMotionTrajectoryPathBloss } from "./IMotionTrajectoryPathBloss";
import type { IMotionTrajectoryPathCurve } from "./IMotionTrajectoryPathCurve";
import type { IMotionTrajectoryPathJoin } from "./IMotionTrajectoryPathJoin";
import type { IMotionTrajectoryPathLeg } from "./IMotionTrajectoryPathLeg";
import type { IMotionTrajectoryPathPiece } from "./IMotionTrajectoryPathPiece";
import type { IMotionTrajectoryPathRow } from "./IMotionTrajectoryPathRow";
import type { IMotionTrajectoryPathStraight } from "./IMotionTrajectoryPathStraight";
import type { IMotionTrajectoryPathTurn } from "./IMotionTrajectoryPathTurn";
import { prepareAdvanceMotionTrajectoryPath } from "./prepareAdvanceMotionTrajectoryPath";
import { prepareIntegrateMotionTrajectoryCurve } from "./prepareIntegrateMotionTrajectoryCurve";
import { prepareMotionTrajectoryCurvature } from "./prepareMotionTrajectoryCurvature";
import { refuseTrajectory } from "../timing/refuseTrajectory";

/**
 * A trajectory's path: its legs measured, eased where it asks, and laid end
 * to end from its start, each clothoid row's pieces placed as it is laid.
 *
 * Each leg lays as one row, or, with a `transition`, as up to three: a
 * half-clothoid in from the join before, the leg's own shape shortened, and a
 * half-clothoid out to the join after. The two halves at a join run the
 * curvature linearly from the leg before's end to the leg after's start
 * through their mean, so curvature is continuous there and each leg keeps its
 * horizontal length. Between straights and turns this keeps the total heading
 * change too: the two halves turn `(κa + κb) L / 2`, what the legs turned over
 * the same `L`.
 *
 * A clothoid row is cut into pieces over which the heading varies by at most
 * half a radian, each piece's start placed once by quadrature from the one
 * before (integrateMotionTrajectoryCurve).
 *
 * A Bloss easement runs its curvature on `3t² − 2t³` of its share instead, so
 * its rate is continuous and 0 at both ends. A transition's two halves are the
 * two halves of one Bloss easement over the whole transition, each knowing its
 * offset in it, so the rate is continuous at the join too.
 *
 * Refuses a leg whose length or radius is not positive, a turn of no angle,
 * a path length that is unrepresentable, and a transition that is not
 * positive or longer than a leg can give.
 */
export function prepareMotionTrajectoryPath(
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
): IMotionTrajectoryPath {
  const fix: string =
    "give the trajectory a start, positive lengths, radii, speeds and rates, and nonzero turns";
  const measures: IMeasure[] = trajectory.legs.map(
    (leg: IAutoMovieMotionTrajectory.ILeg, index: number): IMeasure => {
      const size: number = leg.kind === "turn" ? leg.radius : leg.length;
      if (size <= 0)
        refuseTrajectory(
          `trajectory.legs[${index}]`,
          size,
          "a leg's length or radius must be positive",
          fix,
        );
      if (leg.kind === "turn" && leg.angle === 0)
        refuseTrajectory(
          `trajectory.legs[${index}].angle`,
          leg.angle,
          "a turn must change the heading",
          fix,
        );
      return {
        run:
          leg.kind === "turn"
            ? leg.radius * Math.abs(leg.angle) * DEGREE
            : leg.length,
        start: 0,
        end: 0,
      };
    },
  );
  // Curvature at each leg's ends: a clothoid starts where the leg before ends.
  let before: number = 0;
  trajectory.legs.forEach(
    (leg: IAutoMovieMotionTrajectory.ILeg, index: number): void => {
      const measure: IMeasure = measures[index]!;
      if (leg.kind === "turn") {
        measure.start = Math.sign(leg.angle) / leg.radius;
        measure.end = measure.start;
      } else if (leg.kind === "clothoid") {
        measure.start = before;
        measure.end = leg.curvature;
      }
      before = measure.end;
    },
  );

  // The halves each join's easement takes from the legs on either side.
  const transition: number | undefined = trajectory.transition;
  if (transition !== undefined && transition <= 0)
    refuseTrajectory(
      "trajectory.transition",
      transition,
      "a transition must be positive",
      "give the transition's length in metres, or leave it out",
    );
  const half: number = (transition ?? 0) / 2;
  const bloss: boolean = trajectory.easement === "bloss";
  const steps: boolean[] = measures.map(
    (measure: IMeasure, index: number): boolean =>
      index > 0 && measures[index - 1]!.end !== measure.start,
  );
  if (transition !== undefined) {
    let longest: number = Infinity;
    measures.forEach((measure: IMeasure, index: number): void => {
      const ends: number =
        (steps[index] ? 1 : 0) + (steps[index + 1] === true ? 1 : 0);
      if (ends > 0) longest = Math.min(longest, (2 * measure.run) / ends);
    });
    if (transition > longest)
      refuseTrajectory(
        "trajectory.transition",
        transition,
        `a ${transition} m transition takes more than a leg's length from it`,
        "shorten the transition or lengthen the legs beside a curvature change",
        { type: "range", minimum: 0, maximum: longest, unit: "m" },
      );
  }

  const rows: IMotionTrajectoryPathRow[] = [];
  const legs: IMotionTrajectoryPathLeg[] = [];
  const joins: IMotionTrajectoryPathJoin[] = [];
  let cursor: ICursor = {
    x: trajectory.start.x,
    y: 0,
    z: trajectory.start.z,
    heading: trajectory.start.heading,
    length: 0,
    progress: 0,
  };
  for (const [index, leg] of trajectory.legs.entries()) {
    const measure: IMeasure = measures[index]!;
    const legFrom: number = cursor.length;
    const eased: boolean = transition !== undefined;
    const inward: number = eased && steps[index] ? half : 0;
    const outward: number = eased && steps[index + 1] === true ? half : 0;
    if (!eased && steps[index])
      joins.push({
        index,
        distance: cursor.length,
        before: measures[index - 1]!.end,
        after: measure.start,
      });

    // The core keeps the leg's own shape; a clothoid core keeps its start
    // and rate.
    const coreRun: number = measure.run - inward - outward;
    const rate: number =
      leg.kind === "clothoid" ? (measure.end - measure.start) / measure.run : 0;
    const own: IMotionTrajectoryPathBloss | undefined =
      leg.kind === "clothoid" && leg.easement === "bloss"
        ? {
            full: measure.run,
            offset: 0,
            change: measure.end - measure.start,
          }
        : undefined;
    const coreEnd: number =
      leg.kind === "clothoid"
        ? own === undefined
          ? measure.start + rate * coreRun
          : prepareMotionTrajectoryCurvature({
              start: measure.start,
              rate,
              inserted: false,
              bloss: own,
            })(coreRun)
        : measure.end;
    const lay: ILay = prepareLay(index, leg, measure.run);
    if (inward > 0) {
      const middle: number = (measures[index - 1]!.end + measure.start) / 2;
      const laid: ILaid = lay(cursor, inward, {
        type: "clothoid",
        start: middle,
        rate: (measure.start - middle) / inward,
        inserted: true,
        ...(bloss
          ? {
              bloss: {
                full: 2 * half,
                offset: half,
                change: measure.start - measures[index - 1]!.end,
              },
            }
          : {}),
      });
      rows.push(laid.row);
      cursor = laid.cursor;
    }
    if (coreRun > 0 || (inward === 0 && outward === 0)) {
      const laid: ILaid = lay(
        cursor,
        coreRun,
        leg.kind === "straight"
          ? { type: "straight" }
          : leg.kind === "turn"
            ? {
                type: "turn",
                side: Math.sign(leg.angle),
                radius: leg.radius,
              }
            : {
                type: "clothoid",
                start: measure.start,
                rate,
                inserted: false,
                ...(own === undefined ? {} : { bloss: own }),
              },
      );
      rows.push(laid.row);
      cursor = laid.cursor;
    }
    if (outward > 0) {
      const middle: number = (coreEnd + measures[index + 1]!.start) / 2;
      const laid: ILaid = lay(cursor, outward, {
        type: "clothoid",
        start: coreEnd,
        rate: (middle - coreEnd) / outward,
        inserted: true,
        ...(bloss
          ? {
              bloss: {
                full: 2 * half,
                offset: 0,
                change: measures[index + 1]!.start - coreEnd,
              },
            }
          : {}),
      });
      rows.push(laid.row);
      cursor = laid.cursor;
    }
    legs.push({ leg, from: legFrom, span: cursor.length - legFrom });
  }
  return { rows, legs, joins, length: cursor.length };
}

/** Radians per degree. */
const DEGREE: number = Math.PI / 180;

/** A leg's run and its end curvatures. */
interface IMeasure {
  run: number;
  start: number;
  end: number;
}

/** Where laying has reached. */
interface ICursor {
  x: number;
  y: number;
  z: number;
  heading: number;
  length: number;
  progress: number;
}

/** A clothoid row's curvature law, laid before its pieces are placed. */
interface ILaidCurve extends IMotionTrajectoryPathCurve {
  type: "clothoid";
}

/**
 * Lay one row of a leg over `run` of its horizontal length from the cursor, and
 * return the cursor at its end. A row is the whole leg unless a transition cut it, and
 * takes the leg's grade, so its rise is the leg's in proportion. A clothoid
 * row's pieces are placed from the cursor here, before the row is read.
 */
function prepareLay(
  index: number,
  leg: IAutoMovieMotionTrajectory.ILeg,
  legRun: number,
): ILay {
  const legRise: number = leg.rise ?? 0;
  const reverse: boolean = leg.reverse === true;
  return (
    cursor: ICursor,
    run: number,
    shape:
      | IMotionTrajectoryPathStraight
      | IMotionTrajectoryPathTurn
      | ILaidCurve,
  ): ILaid => {
    const rise: number =
      legRise === 0 ? 0 : run === legRun ? legRise : (legRise * run) / legRun;
    const grade: number = rise === 0 ? 0 : rise / run;
    const ordinary: number =
      rise === 0 ? run : run * Math.sqrt(1 + grade * grade);
    const span: number =
      Math.abs(ordinary) === Infinity ? Math.hypot(run, rise) : ordinary;
    const next: number = cursor.length + span;
    if (next <= cursor.length || Math.abs(next) === Infinity)
      refuseTrajectory(
        `trajectory.legs[${index}]`,
        span,
        "the trajectory must gain a representable distance along each leg",
        "give the trajectory a start, positive lengths, radii, speeds and rates, and nonzero turns",
      );
    const placed: Omit<IMotionTrajectoryPathRow, "advance"> = {
      index,
      leg,
      shape:
        shape.type === "clothoid"
          ? {
              ...shape,
              pieces: placePieces(shape, cursor, run, reverse),
            }
          : shape,
      from: cursor.length,
      span,
      run,
      rise,
      reverse,
      progress: cursor.progress,
      x: cursor.x,
      y: cursor.y,
      z: cursor.z,
      heading: cursor.heading,
    };
    const row: IMotionTrajectoryPathRow = {
      ...placed,
      advance: prepareAdvanceMotionTrajectoryPath(placed),
    };
    const { x, y, z, heading } = row.advance(span);
    return {
      row,
      cursor: {
        x,
        y,
        z,
        heading,
        length: next,
        progress: cursor.progress + (reverse ? -span : span),
      },
    };
  };
}

/** One laid row and where laying has reached after it. */
interface ILaid {
  row: IMotionTrajectoryPathRow;
  cursor: ICursor;
}

/** How a leg lays one of its rows. */
interface ILay {
  (
    cursor: ICursor,
    run: number,
    shape:
      | IMotionTrajectoryPathStraight
      | IMotionTrajectoryPathTurn
      | ILaidCurve,
  ): ILaid;
}

/**
 * Cut a clothoid row into pieces of at most half a radian of heading change
 * and place each piece's start by quadrature from the one before.
 */
function placePieces(
  shape: IMotionTrajectoryPathCurve,
  cursor: ICursor,
  run: number,
  reverse: boolean,
): IMotionTrajectoryPathPiece[] {
  const steepest: number = Math.max(
    Math.abs(shape.start),
    Math.abs(shape.start + shape.rate * run),
  );
  const count: number = Math.max(1, Math.ceil((steepest * run) / 0.5));
  const h: number = (reverse ? cursor.heading + 180 : cursor.heading) * DEGREE;
  const pieces: IMotionTrajectoryPathPiece[] = [
    { ground: 0, x: cursor.x, z: cursor.z, angle: h },
  ];
  const prepareFrom: (
    piece: IMotionTrajectoryPathPiece,
  ) => (ground: number) => IMotionTrajectoryPathPiece =
    prepareIntegrateMotionTrajectoryCurve(shape, h);
  for (let k: number = 1; k < count; k++)
    pieces.push(prepareFrom(pieces[k - 1]!)((run * k) / count));
  return pieces;
}
