import type { IAutoMovieResolvedPieces, IAutoMovieResolvedStatement } from "@automovie/interface";
import { AutoMovieKinematicsCoordinateTolerance, AutoMovieKinematicsMotionAddition } from "@automovie/kinematics";

import type { IAddedLayer } from "./IAddedLayer";
import type { ITimed } from "./ITimed";
import { findingsOf } from "./findingsOf";
import { locateFindings } from "./locateFindings";

/**
 * Lay every addition, and every draw of a manner, over the stated movement.
 *
 * It is the one place that asks for them. Nothing of them is written into the stated movement,
 * so none counts twice when a new way is laid.
 *
 * Whoever writes a new movement asks again. As long as no coordinate of a body that an addition
 * changes or reads has another curve, the layer from before is the answer.
 *
 * @param stated One entry for each body over its whole time, without any addition.
 * @param before The layer that was laid last, or `null`.
 */
export function layAdded(
  { staging, schedule }: Pick<ITimed, "staging" | "schedule">,
  stated: readonly IAutoMovieResolvedPieces[],
  before: IAddedLayer | null,
): IAddedLayer {
  const { seconds } = schedule;
  const numbers: readonly number[] = [...staging.statements.keys()].filter((number) => isAdding(staging.statements[number]!));
  const statements: readonly IAutoMovieResolvedStatement[] = numbers.map((number) => staging.statements[number]!);
  const bodies: ReadonlySet<number> = new Set(
    statements.flatMap((one) => [...one.bodies, ...one.coordinates.map(({ body }) => body)]),
  );
  const below: readonly IAutoMovieResolvedPieces[] = stated.filter(({ body }) => bodies.has(body));
  if (
    before !== null &&
    before.seconds === seconds &&
    before.statements.length === statements.length &&
    before.statements.every((one, index) => one === statements[index]) &&
    before.below.length === below.length &&
    before.below.every((one, index) => hasSameJoints(one, below[index]!))
  )
    return before;
  if (numbers.length === 0) return { statements, seconds, below, pieces: [], parts: [], tolerances: [], frames: [], findings: [] };

  // @todo Hand the measures on that additions follow. Until then the service lays each without
  // its factor and tells it.
  const laid: ReturnType<typeof AutoMovieKinematicsMotionAddition.add> = locateFindings(
    staging,
    staging.statements,
    AutoMovieKinematicsMotionAddition.add({
      staging, schedule, pieces: stated, additions: Int32Array.from(numbers), follows: [], tolerance: staging.staging.tolerance,
    }),
  );
  const { pieces, parts, frames } = laid.value;
  const { tolerance } = staging.staging;
  const tolerances: readonly Float64Array[] = staging.bodies.map(({ rig }) =>
    Float64Array.from(rig.coordinates, (_, coordinate) => AutoMovieKinematicsCoordinateTolerance.read({ rig, coordinate, tolerance })),
  );
  return { statements, seconds, below, pieces, parts, tolerances, frames, findings: findingsOf(laid) };
}

/** Whether a statement adds to a movement. Without a seed a manner draws nothing. */
function isAdding({ statement }: IAutoMovieResolvedStatement): boolean {
  if (statement.type === "manner") return statement.seed !== undefined && (statement.shift?.free ?? 0) > 0;
  return statement.type === "addition";
}

/** Whether two entries of a body move its joints by the same curves. Its root may differ. */
function hasSameJoints(a: IAutoMovieResolvedPieces, b: IAutoMovieResolvedPieces): boolean {
  if (a === b) return true;
  return (
    a.body === b.body &&
    a.interval.start === b.interval.start &&
    a.interval.end === b.interval.end &&
    a.coordinates.every((curve, coordinate) => curve === b.coordinates[coordinate]) &&
    a.still.every((value, coordinate) => value === b.still[coordinate])
  );
}
