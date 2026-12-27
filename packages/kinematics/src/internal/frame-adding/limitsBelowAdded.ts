import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { locateStatement } from "../finding-placing/locateStatement";
import { stagingFinding } from "../finding-placing/stagingFinding";
import { rateAllowance } from "../least-work/rateAllowance";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { listCurveKnots } from "../mass-movement/listCurveKnots";
import { missingTime } from "../schedule-setting/missingTime";
import { curveEnd } from "../staged-motion/curveEnd";
import type { IMeasuredLayers } from "./IMeasuredLayers";
import { certainBelowAdded } from "./certainBelowAdded";
import { cubicBelowAdded } from "./cubicBelowAdded";

/**
 * Take from the passed limits of speed and acceleration what the additions alone have done.
 *
 * An addition is a function of the second. A tremor stays as quick when its phase lasts longer, so
 * more time answers only for the movement below. A limit that this one keeps leaves the list and
 * is told at the additions that lie there. One that it passes stays with what is missing without
 * them, and with what every way through the poses below passes, from which the factor of the time follows.
 *
 * The movement below keeps a limit when it lacks no more than the tolerance of time in the longest
 * phase that the violation touches, as `stretchPhases` counts it. The same measure tells whether
 * every way passes the limit or only the cubic does.
 */
export function limitsBelowAdded(
  timed: ITimed,
  movement: IMeasuredLayers,
  violations: readonly IViolation[],
  coordinates: Int32Array,
): IBelow {
  const { staging, schedule } = timed;
  const bound: ReturnType<typeof certainBelowAdded> = certainBelowAdded(
    timed,
    movement,
  );
  const findings: IPasses.IFinding[] = [];
  const measured: IViolation[] = [...violations];
  const numbers: number[] = [];
  const kept: readonly IViolation[] = violations.flatMap((
    violation,
    index,
  ): readonly IViolation[] => {
    const left: readonly IViolation[] = below(violation, index);
    for (let count: number = 0; count < left.length; ++count)
      numbers.push(coordinates[index]!);
    return left;
  });
  return {
    measured,
    violations: kept,
    coordinates: Int32Array.from(numbers),
    findings,
  };

  /** What is left of a violation without the additions. */
  function below(violation: IViolation, index: number): readonly IViolation[] {
    const { of, bodies, interval, remains } = violation;
    const body: number = bodies[0] ?? -1;
    if (
      of.type !== "limit" ||
        (of.field !== "speed" &&
        of.field !== "acceleration") ||
        body === -1
    )
      return [violation];
    const { field, part, limit } = of;
    const { id } = staging.bodies[body]!;
    const coordinate: number = coordinates[index]!;
    if (coordinate < 0) return [violation];
    const parts: readonly AutoMovieKinematicsMotionAddition.IPart[] = movement.added.parts.filter(
      ({ body: other, coordinate: own, curve }) =>
        other === body && own === coordinate && curve.times[0]! <= interval.end && interval.start <= curveEnd(curve),
    );
    const power: 1 | 2 = field === "speed" ? 1 : 2;
    const time: number = staging.staging.tolerance.time;
    if (parts.length === 0) {
      if ((violation.certain ?? 0) <= 0) return [violation];
      const every: number | null = bound(body, coordinate, interval, power);
      if (every === null) return [violation];
      const excess: number = every - limit.value;
      const allowed: number = rateAllowance(
        schedule.phases,
        interval,
        limit.value,
        power,
        time,
      );
      measured[index] =
        { ...violation, certain: excess > allowed ? excess : 0 };
      return [measured[index]!];
    }
    const greatest: number = greatestBelow(
      movement.pieces,
      parts,
      interval,
      power,
    );
    const longest: number = Math.max(0, ...schedule.phases.filter((one) => touches(one.interval, interval)).map((
      { interval: { start, end } },
    ) => end - start));
    const lacks = (rate: number): boolean => missingTime(rate, limit.value, power, longest) >
      staging.staging.tolerance.time;
    if (lacks(greatest)) {
      const every: number = bound(body, coordinate, interval, power)!;
      const certain: number = lacks(every) ? every - limit.value : 0;
      measured[index] = { ...violation, certain };
      return [
        {
          ...violation,
          remains: { ...remains, value: greatest - limit.value },
          certain,
        },
      ];
    }
    for (const statement of new Set(parts.map((one) => one.statement)))
      findings.push(
        stagingFinding({
          kind: "conflict",
          severity: "warning",
          segments: locateStatement(staging.staging.statements, staging.statements[statement]!.address),
          value: limit.value + Math.abs(remains.value),
          expected: `At most ${limit.value} ${limit.unit} at ${part} of ${id}`,
          reason: `With what is added there ${part} of ${id} passes its limit \`${field}\` by ${Math.abs(remains.value)} ${remains.unit} from ${interval.start} s to ${interval.end} s. The movement below reaches ${greatest} ${limit.unit} and keeps it. More time does not slow an addition, so none is given.`,
          fix: "Make the addition smaller or slower, or raise the limit of the rig.",
        }),
      );
    return [];
  }
}

type IViolation = AutoMovieKinematicsBaseChecking.IViolation;

/** The limits for which more time is asked, and those that no time would keep. */
interface IBelow {
  /** The played misses in the original order, with the same indices as the correction spans. */
  readonly measured: readonly IViolation[];
  readonly violations: readonly IViolation[];

  /** The coordinate of each of `violations`, or -1 where it speaks of none. */
  readonly coordinates: Int32Array;
  readonly findings: readonly IPasses.IFinding[];
}

/** Whether a phase and the time of a violation have more than one second in common, or the one second of a violation. */
function touches(
  phase: IAutoMovieMotionInterval,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  return start === end
    ? phase.start <= start && end <= phase.end
    : phase.start < end && start < phase.end;
}

/** The greatest rate or acceleration of a coordinate over a time, without its additions. */
function greatestBelow(
  pieces: readonly IAutoMovieResolvedPieces[],
  parts: readonly AutoMovieKinematicsMotionAddition.IPart[],
  interval: IAutoMovieMotionInterval,
  order: 1 | 2,
): number {
  const { body, coordinate } = parts[0]!;
  const added: readonly IAutoMovieStagedCurve[] = parts.map(
    ({ curve }) => curve,
  );
  let greatest: number = 0;
  const look = (
    played: IAutoMovieStagedCurve | null,
    second: number,
    seconds: number,
    side: AutoMovieCompilerSide,
  ): void => {
    const range = AutoMovieGeometryCubicPieceOperations.cubicRange(
      cubicBelowAdded(played, added, second, side),
      0,
      0,
      seconds,
      order,
    );
    greatest = Math.max(greatest, -range.least, range.greatest);
  };
  for (const own of pieces) {
    const start: number = Math.max(interval.start, own.interval.start);
    const end: number = Math.min(interval.end, own.interval.end);
    if (own.body !== body || end < start) continue;
    const played: IAutoMovieStagedCurve | null = own.coordinates[coordinate]!;
    if (start === end) {
      look(played, start, 0, "left");
      look(played, start, 0, "right");
      continue;
    }
    const knots: readonly number[] = (played === null ? added : [played, ...added]).flatMap(
      (curve) => listCurveKnots(curve, start, end),
    );
    const cuts: readonly number[] = [...new Set([start, ...knots.filter((one) => start < one && one < end), end])].sort(
      (a, b) => a - b,
    );
    for (let index: number = 1; index < cuts.length; ++index)
      look(played, cuts[index - 1]!, cuts[index]! - cuts[index - 1]!, "right");
  }
  return greatest;
}
