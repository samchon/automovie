import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { certainBetweenPoses } from "../frame-adding/certainBetweenPoses";
import { coordinateName } from "../least-work/coordinateName";
import { rateAllowance } from "../least-work/rateAllowance";
import { needsTime } from "../schedule-setting/needsTime";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";

/**
 * Ask for extra time only where the poses require it.
 *
 * The checker measures the final cubics, including every correction. Its bound
 * on a cell assumes that both ends have to stay. A correction can introduce
 * interior knots solely to draw the way between poses. Recompute the bound
 * across those knots, keeping the measured miss for the caller to report.
 */
export function retimeCorrections(
  timed: ITimed,
  movement: IMovement,
  violations: readonly AutoMovieKinematicsBaseChecking.IViolation[],
): readonly AutoMovieKinematicsBaseChecking.IViolation[] {
  if (movement.corrections.length === 0) return violations;
  const { schedule, staging } = timed;
  const byBody: Map<number, Map<string, IPoses | null>> = new Map();
  return violations.map((violation) => {
    const { of, interval, bodies } = violation;
    if (of.type !== "limit" || !needsTime(violation)) return violation;
    const body: number | undefined = bodies[0];
    if (body === undefined) return violation;
    let parts: Map<string, IPoses | null> | undefined = byBody.get(body);
    if (parts === undefined) {
      parts = new Map();
      byBody.set(body, parts);
    }
    let poses: IPoses | null | undefined = parts.get(of.part);
    if (poses === undefined) {
      const { rig } = staging.bodies[body]!;
      const coordinate: number = rig.coordinates.findIndex(
        (_, index) => coordinateName(rig, index) === of.part,
      );
      poses = coordinate < 0 ? null : posesOf(timed, movement, body, coordinate);
      parts.set(of.part, poses);
    }
    if (poses === null) return violation;
    const order: 1 | 2 = of.field === "speed" ? 1 : 2;
    const { coordinate, added, inner, borders } = poses;
    const required: number = certainBetweenPoses(
      movement.pieces, body, coordinate, added, inner, borders, interval, order,
    );
    const excess: number = required - of.limit.value;
    const allowed: number = rateAllowance(
      schedule.phases, interval, of.limit.value, order, staging.staging.tolerance.time,
    );
    return { ...violation, certain: excess > allowed ? excess : 0 };
  });
}

/** Knots of one coordinate that determine the bound below its additions. */
interface IPoses {
  readonly coordinate: number;
  readonly added: readonly IAutoMovieStagedCurve[];
  readonly inner: ReadonlySet<number>;
  readonly borders: readonly number[];
}

/** Preserve a pose at a shared knot whenever the coordinate has another reason to be there. */
function posesOf(
  { schedule, staging, reads, begin }: ITimed,
  movement: IMovement,
  body: number,
  coordinate: number,
): IPoses | null {
  const inner: Set<number> = new Set();
  const borders: Set<number> = new Set();
  const collect = ({ times }: IAutoMovieStagedCurve): void => {
    borders.add(times[0]!);
    borders.add(times.at(-1)!);
    for (let i: number = 1; i < times.length - 1; ++i) inner.add(times[i]!);
  };
  for (const piece of movement.corrections) {
    if (piece.body !== body) continue;
    const curve: IAutoMovieStagedCurve | null = piece.coordinates[coordinate] ?? null;
    if (curve !== null) collect(curve);
  }
  if (inner.size === 0) return null;
  const added: IAutoMovieStagedCurve[] = [];
  for (const part of movement.added.parts)
    if (part.body === body && part.coordinate === coordinate) {
      added.push(part.curve);
      collect(part.curve);
    }
  const keep = (pieces: readonly IAutoMovieResolvedPieces[]): void => {
    for (const piece of pieces)
      if (piece.body === body)
        for (const time of piece.coordinates[coordinate]?.times ?? []) inner.delete(time);
  };
  keep(movement.stated);
  keep(movement.raised);
  borders.add(schedule.seconds[begin]!);
  for (const { interval } of schedule.phases) {
    borders.add(interval.start);
    borders.add(interval.end);
  }
  for (const index of reads.bodies[body]!.coordinates[coordinate]!) {
    const { from, to, moments } = staging.statements[index]!;
    inner.delete(schedule.seconds[from]!);
    inner.delete(schedule.seconds[to]!);
    for (const moment of moments) inner.delete(schedule.seconds[moment]!);
  }
  for (const time of borders) inner.delete(time);
  return inner.size === 0 ? null : { coordinate, added, inner, borders: [...borders] };
}
