import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAssumedOpen,
} from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { coordinateCubic } from "../motion-measuring/coordinateCubic";
import { coordinateKnots } from "../motion-measuring/coordinateKnots";
import { keyedCoordinates } from "./keyedCoordinates";
import type { prepareStatementsAt } from "./prepareStatementsAt";
import { statedRates } from "./statedRates";

/** Share of the greatest rate of a piece that is a rounding of 0. */
const ROUNDING: number = 1 / AutoMovieGeometryMath.pow(2, 32);

/**
 * Tell whether a base ends while a coordinate still moves and its rig does not say how fast it can
 * come to rest.
 *
 * The rate is that of the movement before the corrections, because a correction does not belong
 * to the base. Where other keys go on with the coordinate it need not come to rest.
 */
export function assumedRest(
  context: IMeasureContext,
  number: number,
  statementsAt: ReturnType<typeof prepareStatementsAt>,
): readonly IAutoMovieStagingAssumedOpen[] {
  const { laid, motion, schedule, staging } = context;
  const resolved = staging.statements[number]!;
  if (resolved.statement.type !== "base") return [];
  const during: IAutoMovieMotionInterval | null = statementInterval(
    resolved,
    schedule,
  );
  if (
    during === null ||
    during.end >= motion.interval.end ||
    during.start >= during.end
  )
    return [];
  const own: number = resolved.bodies[0]!;
  const { rig } = staging.bodies[own]!;
  const taken: ReadonlySet<number> = new Set(
    statementsAt(during.end)
      .filter((one) => one.number !== number && one.interval.end > during.end && one.resolved.bodies[0] === own)
      .flatMap((one) => keyedCoordinates(one.resolved)),
  );
  const source: IAutoMovieStagedMotion = laid ?? motion;
  const body = source.bodies[own]!;
  const moves = (coordinate: number): boolean => {
    if (body.coordinates[coordinate]! < 0) return false;
    const last: number = Math.max(
      during.start,
      ...coordinateKnots(source, body, [coordinate], during),
    );
    const cubic: Float64Array = coordinateCubic(source, body, coordinate, last);
    const { greatest, least } = AutoMovieGeometryCubicPieceOperations.cubicRange(
      cubic,
      0,
      0,
      during.end - last,
      1,
    );
    const rate: number = AutoMovieGeometryCubicPieceOperations.cubicRate(
      cubic,
      0,
      during.end - last,
    );
    return Math.abs(rate) >
      ROUNDING * Math.max(Math.abs(least), Math.abs(greatest));
  };
  return keyedCoordinates(resolved).some(
    (coordinate) => !taken.has(coordinate) && statedRates(rig, coordinate).acceleration === undefined && moves(coordinate),
  )
    ? [{ type: "rest" }]
    : [];
}
