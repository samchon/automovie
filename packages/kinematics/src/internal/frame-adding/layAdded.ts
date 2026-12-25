import type {
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { AutoMovieKinematicsCoordinateTolerance } from "../../services/AutoMovieKinematicsCoordinateTolerance";
import { findingsOf } from "../finding-placing/findingsOf";
import { locateFindings } from "../finding-placing/locateFindings";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { addLaws } from "../motion-addition/addLaws";
import { readsForce } from "../target-solving/readsForce";
import type { IAddedLayer } from "./IAddedLayer";
import { followMeasures } from "./followMeasures";

/** Share of the staging tolerance used to discretize added laws so cubic wave fits stay tight. */
const ADDITION_SHARE: number = 0.1;

/**
 * Lay every addition, and every draw of a manner, over the stated movement.
 *
 * It is the one place that asks for them. Nothing of them is written into the stated movement,
 * so none counts twice when a new way is laid.
 *
 * Whoever writes a new movement asks again. As long as no coordinate of a body that an addition
 * changes or reads has another curve, the layer from before is the answer. A measure that one
 * follows can read any body and its root, so then no curve at all may be another one.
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
  const isFollowing: boolean = statements.some(
    ({ statement }) => statement.type === "addition" && statement.follows !== undefined,
  );
  const bodies: ReadonlySet<number> = new Set(
    statements.flatMap((one) => [
      ...one.bodies,
      ...one.coordinates.map(({ body }) => body),
    ]),
  );
  const below: readonly IAutoMovieResolvedPieces[] = isFollowing
    ? stated
    : stated.filter(({ body }) => bodies.has(body));
  // The first masses bring the forces that a measure waits for.
  const waits: boolean = masses.length > 0 && numbers.some((number) => {
    const { statement } = staging.statements[number]!;
    return statement.type === "addition" && statement.follows !== undefined && readsForce(statement.follows.measure) &&
      !before?.follows.some(({ addition }) => addition === number);
  });
  if (
    before !== null &&
    !waits &&
    before.seconds === seconds &&
    before.statements.length === statements.length &&
    before.statements.every((one, index) => one === statements[index]) &&
    before.below.length === below.length &&
    before.below.every((one, index) => hasSameJoints(one, below[index]!) && (!isFollowing || hasSameRoot(one, below[index]!)))
  )
    return before;
  if (numbers.length === 0)
    return { statements, seconds, below, follows: [], pieces: [], parts: [], tolerances: [], frames: [], findings: [] };

  const { follows, findings } = followMeasures(timed, stated, numbers, {
    led,
    masses,
    before: before?.seconds === seconds ? before.follows : [],
  });
  const { tolerance } = staging.staging;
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
        tolerance: {
          distance: tolerance.distance * ADDITION_SHARE,
          angle: tolerance.angle * ADDITION_SHARE,
          time: tolerance.time,
        },
      },
      tolerance,
    ),
  );
  const { pieces, parts, frames } = laid.value;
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
    statements,
    seconds,
    below,
    follows,
    pieces,
    parts,
    tolerances,
    frames,
    findings: [...findings, ...findingsOf(laid)],
  };
}

/** Whether a statement adds to a movement. Without a seed a manner draws nothing. */
function isAdding({ statement }: IAutoMovieResolvedStatement): boolean {
  if (statement.type === "manner")
    return statement.seed !== undefined &&
    (statement.shift?.free ??
    0) > 0;
  return statement.type === "addition";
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
