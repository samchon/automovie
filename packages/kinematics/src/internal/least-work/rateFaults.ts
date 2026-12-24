import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAimMeasure,
  IAutoMovieStagingGoal,
  IAutoMovieStagingMeasureAngle,
  IAutoMovieStagingMeasureDistance,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { AutoMovieKinematicsFrameVariation } from "../../services/AutoMovieKinematicsFrameVariation";
import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import { askRange } from "../statement-measuring/askRange";
import type { IFaults } from "./IFaults";
import type { IRowBound } from "./IRowBound";
import type { ISampled } from "./ISampled";
import { carriedRelations } from "./carriedRelations";
import { encloseRows } from "./encloseRows";
import { measureBound } from "./measureBound";
import { movementCuts } from "./movementCuts";
import { sampleStatement } from "./sampleStatement";
import { searchFaults } from "./searchFaults";
import { statementBounds } from "./statementBounds";
import { weighRows } from "./weighRows";

/**
 * Find where a distance or an angle does not change as fast as a goal wants.
 *
 * The measure itself is read by the service that reads every statement, as a goal that wants
 * nothing of it, and its change is what is compared. So the bound of its second rate bounds
 * how fast that change changes. Along a direction the third rate of the place bounds its
 * second one too.
 */
export function rateFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  inner: IInner,
  interval: IAutoMovieMotionInterval,
): IFaults {
  const { staging, schedule, pieces, tracks = [] } = props;
  const one: IAutoMovieResolvedStatement = staging.statements[number]!;
  const statement = one.statement as AutoMovieResolvedNumbers<IAutoMovieStagingGoal>;
  const aim = statement.aim as AutoMovieResolvedNumbers<IAutoMovieStagingAimMeasure>;
  const wished: IMeasureBounds = statementBounds(one, schedule.seconds).get(
    null,
  )!;
  const plain: IAutoMovieResolvedStatement = {
    ...one,
    statement: { ...statement, aim: { ...aim, measure: inner, within: {} } },
  };
  const read: AutoMovieKinematicsBaseChecking.IProps = {
    ...props,
    staging: {
      ...staging,
      statements: staging.statements.map((other, index) => (index === number
        ? plain
        : other)),
    },
  };
  const frames: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame] = [
    one.frames[0]!,
    one.frames[1]!,
  ];
  const tolerance: number = aim.tolerance ??
    (inner.type === "angle" ? staging.staging.tolerance.angle : staging.staging.tolerance.distance);
  /** The measure itself behind each reading of its change. */
  const values: Map<ISampled, ISampled> = new Map();
  return searchFaults({
    seconds: movementCuts(props, one, frames, [], interval),
    shortest: staging.staging.tolerance.time,
    side: one.from === one.to ? "left" : "right",
    read: (second: number, side: AutoMovieCompilerSide): ISampled | string => {
      const measured: ISampled | string = sampleStatement(
        read,
        { number, wanted: null, bounds: new Map(), rolled: null },
        second,
        side,
      );
      if (typeof measured === "string") return measured;
      const [row] = measured.rows;
      if (row === undefined || row.change === null)
        return "How fast this measure changes is not known.";
      const found: ISampled = weighRows(second, [
        {
          part: null,
          pair: -1,
          value: row.change,
          unit: row.unit === "deg" ? "deg/s" : "m/s",
          tolerance,
          change: null,
          ...askRange(wished, second, side),
        },
      ]);
      values.set(found, measured);
      return found;
    },
    enclose: (first: ISampled, last: ISampled) => {
      const seen = AutoMovieKinematicsFrameVariation.bound({
        staging,
        pieces,
        tracks,
        frame: frames[1],
        in: frames[0],
        interval: { start: first.second, end: last.second },
        relations: carriedRelations(
          props,
          frames,
          (first.second + last.second) / 2,
        ),
      });
      if (!seen.success) return seen.errors[0]!.reason;
      const { place, axes } = seen.value;
      if (
        (inner.type === "angle" ? axes[1]! : place[1]!) === Infinity && axes[0]! < Infinity
      )
        return "How evenly this measure changes between two seconds has no bound here.";
      const bound: IRowBound | string = measureBound(read, number, seen.value, [
        values.get(first)!,
        values.get(last)!,
      ]);
      if (typeof bound === "string") return bound;
      const second: number = inner.type === "distance" && inner.along !== undefined
        ? place[2]!
        : Infinity;
      return encloseRows(first, last, [
        { first: bound.second, second, fourth: Infinity, asked: null },
      ]);
    },
  });
}

type IInner = AutoMovieResolvedNumbers<IAutoMovieStagingMeasureDistance | IAutoMovieStagingMeasureAngle>;
