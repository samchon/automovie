import type {
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import { boundNumber } from "../motion-measuring/boundNumber";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { laidFrame } from "../motion-measuring/laidFrame";
import type { IReportBasis } from "./IReportBasis";
import { askMeasures } from "./askMeasures";
import { askedTime } from "./askedTime";
import { untestedAnswer } from "./untestedAnswer";

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * Tell how far a frame or a coordinate left the way that was laid for it.
 *
 * The way itself stands in the motion before the corrections, with its pace and its
 * corners. So the frame is compared with where it stands there at the same second.
 */
export function answerPath(
  { context }: IReportBasis,
  number: number,
): readonly IAutoMovieStagingAnswer[] {
  const resolved: IAutoMovieResolvedStatement = context.staging.statements[number]!;
  const { course, tolerance } = resolved.statement as AutoMovieResolvedNumbers<IAutoMovieStagingPath>;
  const time = askedTime(context, resolved);
  if (typeof time === "string")
    return [untestedAnswer(context.motion.interval, null, time)];
  const { interval, side } = time;
  const { laid, staging } = context;
  if (course.type === "rate") {
    const { of, axis } = course.coordinate;
    const part: string = axis === undefined ? of : `${of}.${axis}`;
    if (!laid)
      return [untestedAnswer(interval, part, "motion before the corrections")];
    const use: IAutoMovieResolvedCoordinateUse = resolved.coordinates[0]!;
    const bound: IMeasureBound = boundCoordinate(laid, use);
    const near: number = coordinateTolerance(
      staging.bodies[use.body]!.rig,
      use.coordinates[0]!,
      { ...staging.staging.tolerance, ...tolerance },
    );
    return askMeasures(
      context,
      part,
      [
        {
          reader: { type: "coordinate", use },
          bounds: { least: bound, most: bound },
          tolerance: near > 0 ? near : null,
        },
      ],
      interval,
      side,
    );
  }

  const { attitude } = course;
  const turns: boolean = attitude !== undefined && attitude.type !== "free";
  if (!laid)
    return ["place", ...(turns ? ["heading"] : [])].map((part) => untestedAnswer(interval, part, "motion before the corrections"));
  const frame: IAutoMovieResolvedFrame = resolved.frames[0]!;
  const way: IAutoMovieResolvedFrame = laidFrame(frame);
  const none = { least: null, most: boundNumber(0) };
  const place: readonly IAutoMovieStagingAnswer[] =
    askMeasures(
      context,
      "place",
      [
        {
          reader: { type: "distance", from: way, to: frame, along: null },
          bounds: none,
          tolerance: tolerance?.distance ?? null,
        },
      ],
      interval,
      side,
    );
  if (attitude === undefined || attitude.type === "free") return place;
  const axes: readonly IAutoMovieVector3[] = attitude.type === "along"
    ? [attitude.axis, attitude.upright]
    : AXES;
  return [
    ...place,
    ...askMeasures(
      context, "heading",
      axes.map((axis) => ({ reader: { type: "angle", from: way, to: frame, axisA: axis, axisB: axis, about: null }, bounds: none, tolerance: tolerance?.angle ?? null })),
      interval, side,
    ),
  ];
}

/** A coordinate of a motion, or the sum of those that share it, as a bound of the same one in another motion. */
function boundCoordinate(
  motion: IAutoMovieStagedMotion,
  { body: number, coordinates }: IAutoMovieResolvedCoordinateUse,
): IMeasureBound {
  const body = motion.bodies[number]!;
  return {
    cuts: coordinateKnots(motion, body, coordinates, motion.interval),
    from: (second) => {
      const sum: Float64Array = new Float64Array(4);
      for (const coordinate of coordinates)
        coordinateCubic(motion, body, coordinate, second).forEach((
          value,
          index,
        ) => {
          sum[index] = sum[index]! + value;
        });
      return sum;
    },
  };
}
