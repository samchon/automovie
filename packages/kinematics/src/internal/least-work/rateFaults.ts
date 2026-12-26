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
import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import { askRange } from "../statement-measuring/askRange";
import type { IFaults } from "./IFaults";
import type { ISampled } from "./ISampled";
import type { KeptPart } from "./KeptPart";
import { movementParts } from "./movementParts";
import { prepareStatementPose } from "./prepareStatementPose";
import { sampleStatement } from "./sampleStatement";
import { searchFaults } from "./searchFaults";
import { statementBounds } from "./statementBounds";
import { weighRows } from "./weighRows";

/**
 * Find where a distance or an angle does not change as fast as a goal wants.
 *
 * The measure itself is read by the service that reads every statement, as a goal that wants
 * nothing of it, and its change is what is compared.
 */
export function rateFaults(
  props: AutoMovieKinematicsBaseChecking.IProps,
  number: number,
  inner: IInner,
  interval: IAutoMovieMotionInterval,
  kept: KeptPart,
): IFaults {
  const { staging, schedule } = props;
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
  const poseAt: ReturnType<typeof prepareStatementPose> = prepareStatementPose(read, number);
  return searchFaults({
    kept,
    parts: movementParts(props, one, frames, [], [wished], interval),
    side: one.from === one.to ? "left" : "right",
    read: (second: number, side: AutoMovieCompilerSide): ISampled | string => {
      const measured: ISampled | string = sampleStatement(
        read,
        { number, wanted: null, bounds: new Map(), rolled: null },
        second,
        side,
        poseAt(second, side),
      );
      if (typeof measured === "string") return measured;
      const [row] = measured.rows;
      if (row === undefined || row.change === null)
        return "How fast this measure changes is not known.";
      return weighRows(second, [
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
    },
  });
}

type IInner = AutoMovieResolvedNumbers<IAutoMovieStagingMeasureDistance | IAutoMovieStagingMeasureAngle>;
