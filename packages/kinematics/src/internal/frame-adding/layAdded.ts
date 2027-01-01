import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { findingsOf } from "../finding-placing/findingsOf";
import { locateFindings } from "../finding-placing/locateFindings";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { ADDITION_SHARE } from "../motion-addition/ADDITION_SHARE";
import { addLaws } from "../motion-addition/addLaws";
import { sameValue } from "../motion-measuring/sameValue";
import { readsForce } from "../target-solving/readsForce";
import type { IAddedLayer } from "./IAddedLayer";
import { findFollowed } from "./findFollowed";
import { followMeasures } from "./followMeasures";

/**
 * Lay every addition, and every draw of a manner, over the stated movement.
 *
 * It is the one place that asks for them. Nothing of them is written into the stated movement,
 * so none counts twice when a new way is laid.
 *
 * Whoever writes a new movement asks again. As long as no coordinate of a body that an addition
 * changes or reads has another curve, the layer from before is the answer. A measure that one
 * follows also hangs on the roots, so no curve of a body that can carry what it reads may be
 * another one. A force is read once, so nothing counts for it from then on.
 *
 * @param stated One entry for each body over its whole time, without any addition.
 * @param before The layer that was laid last, or `null`.
 * @param below What else moves the bodies below the additions. Absent, nothing does.
 */
export function layAdded(
  timed: ITimed,
  stated: readonly IAutoMovieResolvedPieces[],
  before: IAddedLayer | null,
  { led, masses }: Pick<IMovement, "led" | "masses"> = { led: [], masses: [] },
): IAddedLayer {
  const { staging, schedule } = timed;
  const { seconds } = schedule;
  const numbers: readonly number[] = [...staging.statements.keys()].filter(
    (number) => isAdding(staging.statements[number]!),
  );
  const statements: readonly IAutoMovieResolvedStatement[] = numbers.map(
    (number) => staging.statements[number]!,
  );
  const bodies: ReadonlySet<number> = new Set(
    statements.flatMap((one) => [
      ...one.bodies,
      ...one.coordinates.map(({ body }) => body),
    ]),
  );
  const below: readonly IAutoMovieResolvedPieces[] = stated.filter(({ body }) =>
    bodies.has(body),
  );
  const { tolerance } = staging.staging;
  const followsCoordinates = statements.length > 0 && statements.every(({ statement }) =>
    statement.type === "addition" && statement.follows?.measure.type === "coordinate");
  // Resolving a lock again allocates a new clock and new occurrences. A
  // coordinate measure reads the stated curves before the lock applies.
  // Keep the occurrence numbers too, since the traces refer to them.
  const sameCoordinates = (prior: IAddedLayer): boolean => {
    if (!followsCoordinates || !prior.sources || prior.findings.length ||
      prior.follows.length !== numbers.length ||
      !prior.follows.every(({ addition }, index) => addition === numbers[index]) ||
      !sameValue(prior.seconds, seconds) || !sameValue(prior.statements, statements) ||
      !sameValue(prior.sources, staging.bodies)) return false;
    const read = findFollowed(timed, numbers);
    return prior.measured?.length === read.size && prior.measured.every(({ body }) => read.has(body));
  };
  const isSameLayer: boolean = before !== null &&
    before.tolerance === tolerance &&
    before.requestedSecond === timed.passes.requestedSecond &&
    before.below.length === below.length &&
    before.statements.length === statements.length &&
    ((before.seconds === seconds && before.statements.every((one, index) => one === statements[index])) ||
      sameCoordinates(before));
  // The first masses bring the forces that a measure waits for.
  const waits: boolean = masses.length > 0 && numbers.some((number) => {
    const { statement } = staging.statements[number]!;
    return statement.type === "addition" && statement.follows !== undefined && readsForce(statement.follows.measure) &&
      !before?.follows.some(({ addition }) => addition === number);
  });
  if (
    before !== null && isSameLayer && !waits &&
    isStill(before.below, stated, hasSameJoints) &&
    isStill(before.measured ?? [], stated, (a, b) => hasSameJoints(a, b) && hasSameRoot(a, b)) &&
    sameLeads(before, led)
  )
    return before;
  if (numbers.length === 0)
    return { statements, seconds, tolerance, below, follows: [], pieces: [], parts: [], tolerances: [], frames: [], findings: [] };

  const { follows, factors, findings } = followMeasures(
    timed,
    stated,
    numbers,
    {
      led,
      masses,
      before: isSameLayer ? before!.follows : [],
      factors: isSameLayer ? before?.factors : undefined,
      ...(isSameLayer && { unmoved: (addition: number) => isUnmoved(timed, before!, stated, led, addition) }),
    },
  );
  const laid: ReturnType<typeof addLaws> = locateFindings(
    staging,
    staging.statements,
    addLaws(
      {
        staging,
        schedule,
        pieces: stated,
        additions: Int32Array.from(numbers),
        follows,
        reads: timed.reads,
        tolerance: {
          distance: tolerance.distance * ADDITION_SHARE,
          angle: tolerance.angle * ADDITION_SHARE,
          time: tolerance.time,
        },
      },
      tolerance,
      isSameLayer ? before?.written : undefined,
    ),
  );
  const { pieces, parts, frames, written } = laid.value;
  const measuring: ReadonlySet<number> = findFollowed(timed, numbers.filter((
    number,
  ) => {
    const { statement } = staging.statements[number]!;
    return statement.type === "addition" && statement.follows !== undefined &&
      !(readsForce(statement.follows.measure) && follows.some(({ addition }) => addition === number));
  }));
  const tolerances: readonly Float64Array[] = staging.bodies.map(({ rig }) =>
    Float64Array.from(rig.coordinates, (_, coordinate) =>
      AutoMovieKinematicsCoordinateTolerance.read({
        rig,
        coordinate,
        tolerance,
      }),
    ),
  );
  return {
    ...(followsCoordinates && { sources: staging.bodies }),
    statements,
    seconds,
    ...(timed.passes.requestedSecond === undefined ? {} : { requestedSecond: timed.passes.requestedSecond }),
    tolerance,
    below,
    measured: stated.filter(({ body }) => measuring.has(body)),
    ...(measuring.size > 0 && { leads: led.filter(({ body }) => measuring.has(body)) }),
    written,
    follows,
    factors,
    pieces,
    parts,
    tolerances,
    frames,
    findings: [...findings, ...findingsOf(laid)],
  };
}

/** Whether every body on which the measure of one addition can hang moves as it did when the layer was laid. */
function isUnmoved(
  timed: ITimed,
  { measured = [], leads = [] }: IAddedLayer,
  stated: readonly IAutoMovieResolvedPieces[],
  led: readonly IMovement.ILed[],
  addition: number,
): boolean {
  const read: ReadonlySet<number> = findFollowed(timed, [addition]);
  const own: readonly IAutoMovieResolvedPieces[] = measured.filter(({ body }) => read.has(body));
  return own.length === read.size &&
    isStill(own, stated, (a, b) => hasSameJoints(a, b) && hasSameRoot(a, b)) &&
    sameLeads({ measured: own, leads: leads.filter(({ body }) => read.has(body)) }, led);
}

/** A root curve only counts where a lead uses it. The last lead at an overlap sets its axes. */
function sameLeads(before: Pick<IAddedLayer, "measured" | "leads">, led: readonly IMovement.ILed[]): boolean {
  const { measured, leads = [] } = before;
  if (!measured?.length || led.length === 0) return leads.length === 0;
  const bodies = new Set(measured.map(({ body }) => body));
  let index = 0;
  for (const one of led) {
    if (!bodies.has(one.body)) continue;
    const prior = leads[index++];
    if (prior === undefined || prior.body !== one.body || prior.in !== one.in ||
      prior.interval.start !== one.interval.start || prior.interval.end !== one.interval.end)
      return false;
  }
  return index === leads.length;
}

/** Whether a statement adds to a movement. Without a seed a manner draws nothing. */
function isAdding({ statement }: IAutoMovieResolvedStatement): boolean {
  if (statement.type === "manner")
    return statement.seed !== undefined &&
    (statement.shift?.free ??
    0) > 0;
  return statement.type === "addition";
}

/** Whether each entry is still the same one in the movement. */
function isStill(
  entries: readonly IAutoMovieResolvedPieces[],
  stated: readonly IAutoMovieResolvedPieces[],
  isSame: (a: IAutoMovieResolvedPieces, b: IAutoMovieResolvedPieces) => boolean,
): boolean {
  if (entries.length === 0) return true;
  const now: ReadonlyMap<number, IAutoMovieResolvedPieces> = new Map(
    stated.map((one) => [one.body, one]),
  );
  return entries.every((one) => {
    const other: IAutoMovieResolvedPieces | undefined = now.get(one.body);
    return other !== undefined && isSame(one, other);
  });
}

/** Whether two entries of a body move its joints by the same curves. Its root may differ. */
function hasSameJoints(
  a: IAutoMovieResolvedPieces,
  b: IAutoMovieResolvedPieces,
): boolean {
  if (a === b) return true;
  return (
    a.body === b.body &&
    a.interval.start === b.interval.start &&
    a.interval.end === b.interval.end &&
    a.coordinates.length === b.coordinates.length &&
    a.still.length === b.still.length &&
    a.coordinates.every((curve, coordinate) => curve === b.coordinates[coordinate]) &&
    a.still.every((value, coordinate) => value === b.still[coordinate])
  );
}

/** Whether two entries of a body lead its root by the same curves. */
function hasSameRoot(
  a: IAutoMovieResolvedPieces,
  b: IAutoMovieResolvedPieces,
): boolean {
  return a.holder === b.holder &&
    a.place === b.place &&
    a.attitude === b.attitude;
}
