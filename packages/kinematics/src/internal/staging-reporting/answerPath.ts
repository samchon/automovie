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

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { boundNumber } from "../motion-measuring/boundNumber";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { wayFrame } from "../motion-measuring/wayFrame";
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
 * A frame is compared with where its declared way leads it at the same second, as the check of the
 * movement does. The motion before the corrections has the way only where a root follows it: joints
 * go there from pose to pose, so it may leave the way itself.
 *
 * A coordinate with a stated rate has its place in the motion before the corrections alone.
 */
export function answerPath(
  { context, wanted }: IReportBasis,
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
  const led: AutoMovieKinematicsBaseChecking.IWanted | undefined = wanted.find(
    ({ statement }) => statement === number,
  );
  if (
    led === undefined ||
    led.place === null ||
    (turns &&
    led.attitude === null)
  )
    return ["place", ...(turns ? ["heading"] : [])].map((part) => untestedAnswer(interval, part, "place to which the way leads its frame"));
  const frame: IAutoMovieResolvedFrame = resolved.frames[0]!;
  const track: AutoMovieKinematicsFrameReading.ITrack = wayFrame(
    frame,
    { ...led, place: led.place },
    interval,
  );
  const way: IAutoMovieResolvedFrame = track.frame;
  const beside: IMeasureContext = {
    ...context,
    tracks: [track, ...context.tracks],
  };
  const none = { least: null, most: boundNumber(0) };
  const place: readonly IAutoMovieStagingAnswer[] =
    askMeasures(
      beside,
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
      beside, "heading",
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
