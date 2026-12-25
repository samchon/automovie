import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { AutoMovieKinematicsNumberWriting } from "../../services/AutoMovieKinematicsNumberWriting";
import { placeFinding } from "../finding-placing/placeFinding";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { IRateRun } from "./IRateRun";
import { runShares } from "./runShares";

/**
 * List the coordinates that run at a stated rate, each with its rate over the seconds.
 *
 * A rate that is shared among several coordinates is divided as their value is. A rate whose keys
 * never come states nothing, which is told.
 */
export function listRates(
  passes: Pick<IPasses, "tell">,
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
): readonly IRateRun[] {
  return staging.statements.flatMap((
    { statement: path, coordinates, moments },
    statement,
  ): readonly IRateRun[] => {
    if (path.type !== "path" || path.course.type !== "rate") return [];
    const interval: IAutoMovieMotionInterval = statementInterval(staging, seconds, statement);
    if (!(interval.start < interval.end)) return [];
    const { rate: scalar } = path.course;
    // Both moments of the interval stand before those of the keys.
    const keys: Int32Array = typeof scalar === "number" ? new Int32Array(0) : moments.subarray(2, 2 + scalar.keys.length);
    const write = (share: number): IAutoMovieStagedCurve | null =>
      AutoMovieKinematicsNumberWriting.write({
        scalar:
          typeof scalar === "number"
            ? share * scalar
            : { keys: scalar.keys.map(({ value, rate }) => ({ value: share * value, rate: rate === undefined ? null : share * rate })) },
        seconds: Array.from(keys, (moment) => seconds[moment]!),
        interval,
      });
    const whole: IAutoMovieStagedCurve | null = write(1);
    if (whole === null) {
      passes.tell(
        placeFinding(
          staging,
          statement,
          stagingFinding({
            kind: "missing",
            severity: "warning",
            segments: ["course", "rate"],
            value: null,
            expected: "A key at a moment that comes",
            reason: "No key of this rate has a second, so nothing states it. The coordinate moves as if the path were not there.",
            fix: "State a key at a moment that happens, or a plain number.",
          }),
        ),
      );
      return [];
    }
    const [use] = coordinates;
    const { body, coordinates: numbers } = use!;
    const ramp: number = path.pace.type === "even" ? path.pace.ramp : 0;
    const shares: readonly number[] = runShares(staging, use!, { rate: whole, interval, ramp });
    return Array.from(numbers).flatMap((
      coordinate,
      part,
    ): readonly IRateRun[] => {
      const rate: IAutoMovieStagedCurve | null = write(shares[part]!);
      return rate === null ? [] : [{ statement, body, coordinate, interval, rate, ramp }];
    });
  });
}
