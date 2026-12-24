import type { IAutoMovieMotionInterval, IAutoMovieResolvedStaging, IAutoMovieStagedCurve } from "@automovie/interface";
import { AutoMovieKinematicsNumberWriting } from "@automovie/kinematics";

import type { IPasses } from "./IPasses";
import type { IRateRun } from "./IRateRun";
import { placeFinding } from "./placeFinding";
import { stagingFinding } from "./stagingFinding";
import { statementInterval } from "./statementInterval";

/**
 * List the coordinates that run at a stated rate, each with its rate over the seconds.
 *
 * A rate that is shared among several coordinates is divided as their value is. Without stated
 * shares the solve divides it, and no coordinate has a rate of its own. A rate whose keys never
 * come states nothing, which is told.
 */
export function listRates(
  passes: Pick<IPasses, "tell">,
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
): readonly IRateRun[] {
  return staging.statements.flatMap(({ statement: path, coordinates, moments }, statement): readonly IRateRun[] => {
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
    if (write(1) === null) {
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
    const { body, coordinates: numbers, shares } = coordinates[0]!;
    const ramp: number = path.pace.type === "even" ? path.pace.ramp : 0;
    return Array.from(numbers).flatMap((coordinate, part): readonly IRateRun[] => {
      const share: number | undefined = numbers.length === 1 ? 1 : shares?.[part];
      const rate: IAutoMovieStagedCurve | null = share === undefined ? null : write(share);
      return rate === null ? [] : [{ statement, body, coordinate, interval, rate, ramp }];
    });
  });
}
