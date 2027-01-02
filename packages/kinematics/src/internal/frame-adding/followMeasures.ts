import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddition,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { findingsOf } from "../finding-placing/findingsOf";
import { locateStatement } from "../finding-placing/locateStatement";
import type { IMovement } from "../leg-solving/IMovement";
import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { stiffLoose } from "../loose-running/stiffLoose";
import { findLed } from "../mass-leading/findLed";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import { traceMotion } from "../motion-measuring/traceMotion";
import { carryRoots } from "../root-carrying/carryRoots";
import { readsForce } from "../target-solving/readsForce";
import type { IFollowedMeasure } from "./IFollowedMeasure";

/**
 * Read what additions follow from the movement below them, each over the time of its addition.
 *
 * Without such an addition nothing is written and nothing is measured. A force waits until the masses
 * have placed the roots that they carry. It is read from the first movement in which they have, and
 * stays as it is from there on, because an addition that changes the forces which it follows would
 * chase itself. Every other measure that was read before is kept while its own sources stand still
 * and it may be as wrong as before, so an edit of one joint reads again only what hangs on it.
 *
 * Each is measured as exactly as the tolerance of the staging asks of what its addition moves.
 *
 * @param stated The stated movement, without any addition.
 * @param numbers The additions and the manners that are laid.
 * @param below What else moves the bodies, and what was read before.
 */
export function followMeasures(
  timed: ITimed,
  stated: readonly IAutoMovieResolvedPieces[],
  numbers: readonly number[],
  { led, masses, before, factors: known = [], unmoved }: Pick<IMovement, "led" | "masses"> & {
    readonly before: readonly IFollowedMeasure[];
    /** How far factors may be wrong, as an earlier movement at the same seconds has told. */
    readonly factors?: readonly AutoMovieKinematicsMotionAddition.IFactorTolerance[] | undefined;
    /** Whether no body that the measure of an addition can hang on has moved otherwise since `before`. */
    readonly unmoved?: (addition: number) => boolean;
  },
): IFollows {
  const { passes, staging, reads, schedule, tracks } = timed;
  const findings: IPasses.IFinding[] = [];
  const follows: IFollowedMeasure[] = [];
  let surfaced: ITimed["staging"] | undefined;
  let written: IAutoMovieStagedMotion | null | undefined;
  let measureContext: IMeasureContext | undefined;
  // A law that trails or swings on hangs on the movement below it. Every other one makes the same way over each.
  let tolerances: readonly AutoMovieKinematicsMotionAddition.IFactorTolerance[] | undefined =
    known.length > 0 && !numbers.some((number) => {
      const { statement } = staging.statements[number]!;
      return statement.type === "addition" && statement.follows !== undefined &&
        (statement.law.type === "lag" || (statement.law.type === "decay" && statement.law.start === "motion"));
    }) ? known : undefined;
  let retained: Map<number, IFollowedMeasure> | undefined;
  for (const number of numbers) {
    const { statement, address, from, to } = staging.statements[number]!;
    if (statement.type !== "addition" || statement.follows === undefined)
      continue;
    const { factors, measure } = statement.follows;
    if (!retained && before.length > 0) {
      retained = new Map();
      for (const one of before)
        if (!retained.has(one.addition)) retained.set(one.addition, one);
    }
    const prior: IFollowedMeasure | undefined = retained?.get(number);
    if (
      prior !== undefined &&
      (readsForce(measure) ||
        (prior.allowed !== undefined && unmoved?.(number) === true && prior.allowed === allowedOf(number)))
    ) {
      follows.push(prior);
      if (prior.findings) findings.push(...prior.findings);
      continue;
    }
    if (
      readsForce(measure) &&
      masses.length === 0 &&
      findLed(timed).length > 0
    )
      continue;
    if (written === undefined) {
      const motion: IAutoMovieStagedMotion | null = write();
      written = motion && passes.prepareSurfaces(motion);
    }
    if (written === null) break;
    const interval: IAutoMovieMotionInterval = {
      start: Math.max(schedule.seconds[from]!, written.interval.start),
      end: Math.min(schedule.seconds[to]!, written.interval.end),
    };
    // One that never lasts is not laid.
    if (interval.start >= interval.end) continue;
    const allowed: number = allowedOf(number);
    surfaced ??= passes.prepareSurfaces(staging);
    measureContext ??= createContext(
      { staging: surfaced, schedule, motion: written, tracks },
      null,
      passes.weighRig,
    );
    const traced: ReturnType<typeof traceMotion> = traceMotion(
      {
        staging: surfaced,
        schedule,
        motion: written,
        tracks,
        statement: number,
        measure: 0,
        ...(passes.requestedSecond === undefined ? {} : { instants: [passes.requestedSecond] }),
        interval,
        tolerance: toleranceOf(factors, allowed),
      },
      measureContext,
    );
    const located: readonly IPasses.IFinding[] = findingsOf(traced).map((one) => ({
      ...one, segments: [...locateStatement(staging.staging.statements, address), "follows"],
    }));
    findings.push(...located);
    if (traced.value !== null)
      follows.push({
        addition: number,
        values: traced.value.values,
        allowed,
        ...(located.length > 0 && { findings: located }),
      });
  }
  return { follows, factors: tolerances ?? known, findings };

  /** How far the factors of an addition may be wrong. */
  function allowedOf(addition: number): number {
    tolerances ??= AutoMovieKinematicsMotionAddition.tolerate({
      staging, reads, schedule, pieces: stated, additions: Int32Array.from(numbers), tolerance: staging.staging.tolerance,
    });
    return tolerances.find((one) => one.addition === addition)!.factor;
  }

  /** The movement below with a place for each root. */
  function write(): IAutoMovieStagedMotion | null {
    // What is wrong with these roots is told where they are laid to be played.
    const carried: ReturnType<typeof carryRoots> = carryRoots(
      { ...timed, passes: { ...timed.passes, tell: () => undefined } },
      stated,
      led,
    );
    if (!carried.success) {
      findings.push(...findingsOf(carried));
      return null;
    }
    return AutoMovieKinematicsMotionWriting.draft({
      staging,
      schedule,
      pieces: carried.value.pieces,
      loose: stiffLoose(staging, schedule),
      events: [],
    }).value;
  }
}

/** The measures over time, and what is wrong with them. */
interface IFollows {
  readonly follows: readonly IFollowedMeasure[];

  /** How far their factors may be wrong. Empty when none was measured. */
  readonly factors: readonly AutoMovieKinematicsMotionAddition.IFactorTolerance[];

  readonly findings: readonly IPasses.IFinding[];
}

/** How far the measured value may be wrong, in its own unit, so that no factor is wrong by more than is allowed. */
function toleranceOf(
  factors: IAutoMovieStagingAddition.IFollow["factors"],
  allowed: number,
): number {
  const steepest: number = Math.max(
    0,
    ...factors.slice(1).map(({ at, factor }, index) => Math.abs((factor - factors[index]!.factor) / (at - factors[index]!.at))),
  );
  return steepest === 0 ? Infinity : allowed / steepest;
}
