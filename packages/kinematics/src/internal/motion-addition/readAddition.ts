import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { AdditionStatement } from "./AdditionStatement";
import type { IAdditionUse } from "./IAdditionUse";
import type { IAdditionWork } from "./IAdditionWork";
import type { ScalarStatement } from "./ScalarStatement";
import { coordinateName } from "./coordinateName";
import { divideUse } from "./divideUse";
import { followMeasure } from "./followMeasure";
import { rampPieces } from "./rampPieces";
import { readTrack } from "./readTrack";
import { refuseAddition } from "./refuseAddition";
import { statementSpan } from "./statementSpan";
import { writeKeys } from "./writeKeys";

/**
 * Read what an addition states over its interval. The answer is `null` when it does not last or
 * changes nothing.
 *
 * A swing that starts with the speed of its target counts by that speed: its law is the answer to
 * a speed of 1, and the weight of each target has the target's own speed in it, as it is just
 * before the start and in the movement below all additions.
 */
export function readAddition(
  props: AutoMovieKinematicsMotionAddition.IProps,
  statement: number,
): IAutoMovieStagingResult<IAdditionWork | null> {
  const { staging, schedule: { seconds }, pieces, follows } = props;
  const read = staging.statements[statement]!;
  const addition = read.statement as AdditionStatement;
  const { law, on, size, ramp } = addition;
  const span: IAutoMovieMotionInterval | null = statementSpan(props, statement);
  if (span === null || span.start === span.end) return { success: true, value: null };
  const { start: begin, end } = span;
  // An earlier target reads the law beyond its end.
  const last: number = Math.max(end, ...on.map(({ delay }) => end - (delay ?? 0)));
  const warnings: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];

  // The moments stand in the order of the fields: the interval, those of the law, those of the size.
  let moment: number = 2;
  const take = (count: number): readonly number[] => {
    moment += count;
    return Array.from(read.moments.subarray(moment - count, moment), (one) => seconds[one]!);
  };
  const write = (scalar: ScalarStatement, until: number): IAutoMovieStagedCurve | null =>
    writeKeys(scalar, typeof scalar === "number" ? [] : take(scalar.keys.length), begin, until);
  const silent = (field: string): IAutoMovieStagingResult<never> => refuseAddition(statement, {
    kind: "missing", value: null, expected: `A key of the ${field} at a moment that comes`,
    reason: `No key of the ${field} has a second, so nothing states it.`, fix: "State a key at a moment that happens, or a plain number.",
  });
  const given: IAutoMovieStagedCurve | number | null = law.type === "wave" ? write(law.period, last)
    : law.type === "keys" ? write(law.curve, last)
      : law.type === "decay" ? take(1)[0]! : null;
  if (given === null && law.type === "wave") return silent("period");
  if (given === null && law.type === "keys") return silent("curve");

  const scales: IAutoMovieStagedCurve[] = [];
  if (size !== undefined) {
    const written: IAutoMovieStagedCurve | null = write(size, end);
    if (written === null) return silent("size");
    scales.push(written);
  }
  if (addition.follows) {
    const followed = follows.find((one) => one.addition === statement);
    if (!followed) return refuseAddition(statement, {
      kind: "missing", value: null, expected: "The values of the measure that it follows",
      reason: "The addition follows a measure, and its values were not handed on.", fix: "Read the measure over the movement below, or state no measure.",
    });
    scales.push(followMeasure(followed.values, addition.follows.factors, begin, end));
  }
  if (ramp > 0) scales.push(rampPieces(ramp, begin, end));

  const uses: IAdditionUse[] = [];
  const frames: number[] = [];
  let named: number = 0;
  for (const [index, target] of on.entries()) {
    if (target.type === "frame") {
      if (law.type === "decay" && law.start === "motion") return refuseAddition(statement, {
        kind: "unsupported", value: index, expected: "A coordinate, or a start with a stated speed",
        reason: `Target ${index} is a frame, and how fast it moves is known only when the poses are.`, fix: "Name the coordinates that swing on, or state the start as speed with its size.",
      });
      frames.push(index);
      continue;
    }
    const use: IAutoMovieResolvedCoordinateUse = read.coordinates[named++]!;
    const parts: readonly number[] | null = divideUse(staging.bodies[use.body]!.rig, use);
    if (parts === null) return refuseAddition(statement, {
      kind: "unsupported", value: target.coordinate.of, expected: "A share whose parts are stated",
      reason: "The parts of this share follow from the comfort of a pose, and an addition is laid before any pose is solved.", fix: "Name the joints one by one, each with its factor.",
    });
    for (const [part, coordinate] of use.coordinates.entries()) {
      const track: IAutoMovieStagedCurve | null = readTrack(pieces, use.body, coordinate);
      if (track === null) return refuseAddition(statement, {
        kind: "missing", value: coordinateName(staging, use.body, coordinate), expected: "A movement below the addition",
        reason: `No movement of ${coordinateName(staging, use.body, coordinate)} was handed on, so there is nothing that the addition lies over.`, fix: "Lay the body before its additions.",
      });
      let weight: number = target.factor * parts[part]!;
      if (law.type === "decay" && law.start === "motion") {
        const speed: number = rateBefore(track, given as number);
        // A start that never comes is not a number and leaves nothing to tell.
        if (speed === 0 && (given as number) <= end) warnings.push(...refuseAddition(statement, {
          kind: "conflict", value: 0, expected: "A target that moves just before the swing starts",
          reason: `${coordinateName(staging, use.body, coordinate)} rests just before the start, so it has no speed to swing on with.`, fix: "Start the swing where the target moves, or state its start as speed.",
        }).errors.map((error) => ({ ...error, severity: "warning" as const })));
        weight *= speed;
      }
      if (weight !== 0) uses.push({ body: use.body, coordinate, weight, delay: target.delay ?? 0 });
    }
  }
  const told = warnings.length > 0 ? { warnings } : {};
  if (uses.length === 0 && frames.length === 0) return { success: true, value: null, ...told };

  // The law of a wave or a swing, every product of two scales, and that of the law with them.
  const changing: number = scales.filter(({ coefficients }) => coefficients.some((one, index) => index % 4 > 0 && one !== 0) || coefficients.length > 4).length;
  const steps: number = (law.type === "wave" || law.type === "decay" ? 1 : 0) + changing;
  return {
    success: true,
    value: {
      statement, addition, begin, end, uses, frames, given, scales, steps,
      ahead: law.type === "lag" ? read.coordinates[named]! : null,
    },
    ...told,
  };

  function rateBefore(track: IAutoMovieStagedCurve, second: number): number {
    if (second > -Infinity) {
      const [value, rate]: readonly Float64Array[] = [new Float64Array(1), new Float64Array(1)];
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(track, second, "left", value!, rate!);
      return rate![0]!;
    }
    return 0;
  }
}
