import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { statedBy } from "../joint-keeping/statedBy";
import { couplingCoordinates } from "../least-work/couplingCoordinates";
import type { IComfortPart } from "../motion-measuring/IComfortPart";
import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import { nameCoordinate } from "../motion-measuring/nameCoordinate";
import { measureCover } from "../rig-asking/measureCover";
import { walkBetweenLinks } from "../rig-asking/walkBetweenLinks";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { askStatement } from "../statement-measuring/askStatement";
import { measureStatement } from "../statement-measuring/measureStatement";
import { AT_LIMIT } from "./AT_LIMIT";
import { prepareComfort } from "./prepareComfort";

/**
 * Set one independent joint without a search.
 *
 * The borders of all statements and the range leave one stretch of values, and the cost of a single unknown is a
 * row of squares. So its least there is known in closed form, and it is the answer of the whole solve.
 *
 * @param bases Bases of an independent target with no other start, carrying relation or rate request.
 *   A slide on its base already costs zero, so an exact frame wish there needs only a measurement.
 * @returns `null` where a search has to decide: when anything else is asked, when no value serves all of it, when
 *   other joints or the border of a ball hang on it, or when rates are wanted.
 */
export function settleJoint(
  props: Pick<
    AutoMovieKinematicsPoseSolve.IProps,
    "staging" | "part" | "second" | "side" | "seconds" | "near" | "costs" | "habits"
  >,
  bases: readonly number[] = [],
  tied: typeof isTied = isTied,
  freshFrame: boolean = false,
): AutoMovieKinematicsPoseSolve.ISolved | null {
  const { staging, part, near } = props;
  const [unknown, ...others] = part.unknowns;
  if (
    unknown === undefined ||
    others.length > 0 ||
    unknown.root ||
    unknown.coordinates.length === 0
  )
    return null;
  const { body } = unknown;
  const { id, rig } = staging.bodies[body]!;
  const start: IAutoMovieResolvedPose.IBody | undefined = near.bodies.find(
    (one) => one.body === body,
  );
  if (
    start === undefined ||
    (start.velocity !== null &&
    start.rates !== null)
  )
    return null;

  const target = part.statements[0];
  const allowFresh: boolean = freshFrame && staging.bodies[body]!.fixed;
  if ((bases.length > 0 || allowFresh) && part.statements.length === 1 && target !== undefined) {
    const { statement, frames, rank } = staging.statements[target]!;
    if (statement.type === "goal" && statement.aim.type === "frame") {
      // At the near posture, departure cost is zero and strictly positive elsewhere.
      // When every open joint is free of ties and net comfort pull, strictly interior
      // to its range, and every active row has exact zero residual, `near` itself is
      // the unique global optimum without building or searching a pose problem.
      const baseStated = bases.length > 0 ? statedBy(staging, bases) : null;
      const habitSet: ReadonlySet<number> | null =
        props.habits.length > 0 ? new Set(props.habits) : null;
      let canSettleAtNear: boolean =
        rank !== null &&
        statement.aim.velocity === undefined &&
        (allowFresh || props.habits.length === 0) &&
        frames.every((frame) => frame.type === "fixed" && (frame.body === body || frame.body < 0));
      for (let i: number = 0; canSettleAtNear && i < unknown.coordinates.length; ++i) {
        const coord: number = unknown.coordinates[i]!;
        const { motion: coordMotion, by: coordBy, unit: coordUnit } = rig.coordinates[coord]!;
        if (
          coordBy !== null ||
          coordMotion === "swing-x" ||
          coordMotion === "swing-y" ||
          tied(rig, coord) ||
          !(props.costs[i]! > 0) ||
          (!allowFresh && (baseStated === null || !baseStated(body, coord)))
        ) {
          canSettleAtNear = false;
          break;
        }
        const coordRoom: Room.IRigRoom = Room.roomOf(rig, coord, start.values);
        const value: number = start.values[coord]!;
        const margin: number = AT_LIMIT * (coordRoom.most - coordRoom.least);
        if (!(value - coordRoom.least > margin && coordRoom.most - value > margin)) {
          canSettleAtNear = false;
          break;
        }
        if (habitSet !== null && habitSet.has(i)) {
          const coordScale: number = coordUnit === "deg" ? DEGREE : 1;
          const comfort = prepareComfort(coordinateFreedomOf(rig, coord), 1 / coordScale);
          if (comfort !== null && slopeAt(comfort.parts, value) !== 0) {
            canSettleAtNear = false;
            break;
          }
        }
      }
      if (!canSettleAtNear) return null;
      const measured = measureStatement({
        staging,
        statement: target,
        pose: { bodies: [start] },
        second: props.second,
        seconds: props.seconds,
        side: props.side,
        unknowns: [],
        kept: [],
        ways: [],
        moved: [],
        solids: null,
        bases: null,
      });
      if (
        !measured.success ||
        measured.warnings?.length ||
        !measured.value.rows.length
      )
        return null;
      // A tolerance is enough to pass a check, but even a smaller departure
      // might still change the best pose. Require exact zero residual on every row.
      const { rows } = measured.value;
      if (
        !rows.every(
          (row) =>
            (row.unit === "m" || row.unit === "deg") &&
            row.least <= row.value &&
            row.value <= row.most &&
            row.tolerance > 0,
        )
      )
        return null;
      return {
        pose: { bodies: [{ ...start, velocity: null, rates: null }] },
        answers: rows.map(({ part, pair, unit }) => ({
          statement: target,
          pair,
          part,
          outcome: { type: "met", remains: { value: 0, unit }, by: "samples" },
        })),
        limits: [],
        rounds: 0,
        stopped: "settled",
        eased: true,
      };
    }
  }
  if (unknown.coordinates.length !== 1) return null;
  const coordinate: number = unknown.coordinates[0]!;
  const { motion, by } = rig.coordinates[coordinate]!;
  if (by !== null || motion === "swing-x" || motion === "swing-y" || tied(rig, coordinate))
    return null;
  const room: Room.IRigRoom = Room.roomOf(rig, coordinate, start.values);
  let [low, high]: readonly [number, number] = [room.least, room.most];
  const statements: readonly number[] = [...part.statements].sort(
    (a, b) => (staging.statements[a]!.rank ?? 0) - (staging.statements[b]!.rank ?? 0) || a - b,
  );
  const findings: StagedFinding[] = [];
  for (const number of statements) {
    if (staging.statements[number]!.statement.type !== "goal") return null;
    const asks: ReturnType<typeof askStatement> = askStatement(
      { ...props, ways: [], moved: [] },
      number,
      findings,
    );
    const ask = asks[0];
    if (
      asks.length !== 1 ||
      ask?.type !== "measure" ||
      ask.reader.type !== "coordinate"
    )
      return null;
    const { use } = ask.reader;
    if (
      use.body !== body ||
      use.coordinates.length !== 1 ||
      use.coordinates[0] !== coordinate
    )
      return null;
    if (use.shares !== null && use.shares[0] !== 1) return null;
    low = Math.max(low, ask.asked.least);
    high = Math.min(high, ask.asked.most);
  }
  if (findings.length > 0 || low > high) return null;

  const { unit } = rig.coordinates[coordinate]!;
  const scale: number = unit === "deg" ? DEGREE : 1;
  const from: number = start.values[coordinate]!;
  const cost: number = props.costs[0]! / (scale * scale);
  const parts: readonly IComfortPart[] = props.habits.includes(0)
    ? (prepareComfort(coordinateFreedomOf(rig, coordinate), 1 / scale)?.parts ?? [])
    : [];
  const value: number = easiest(parts, cost, from, low, high);
  const values: Float64Array = start.values.slice();
  values[coordinate] = value;

  const limits: IAutoMovieStagingOpponentLimit[] = [];
  const slope: number = slopeAt(parts, value) + 2 * cost * (value - from);
  if (slope === 0 ? false : value === (slope > 0 ? room.least : room.most))
    limits.push({ type: "limit", body: id, part: nameCoordinate(rig, coordinate), field: "range", limit: { value, unit } });
  return {
    pose: { bodies: [{ ...start, values, velocity: null, rates: null }] },
    answers: statements.map((statement) => ({
      statement,
      pair: -1,
      part: null,
      outcome: { type: "met", remains: { value: 0, unit }, by: "samples" },
    })),
    limits,
    rounds: 0,
    stopped: "settled",
    eased: true,
  };
}

/** Whether another joint takes its value from this one, or gives it one. */
function isTied(rig: IAutoMovieResolvedRig, coordinate: number): boolean {
  for (const index of ties(rig))
    if (index === null || index === coordinate) return true;
  return false;
}

export namespace settleJoint {
  /** Read only enough of a rig to decide each question, once per play. */
  export function prepareTies(): typeof isTied {
    const readers = new Map<IAutoMovieResolvedRig, (index: number) => boolean>();
    return (rig, coordinate) => {
      let read = readers.get(rig);
      if (!read) {
        const source = ties(rig);
        const found = new Set<number>();
        let ended = false;
        let missing = false;
        read = (index) => {
          if (found.has(index)) return true;
          while (!ended) {
            const next = source.next();
            if (next.done || next.value === null) {
              ended = true;
              missing = !next.done;
              break;
            }
            found.add(next.value);
            if (next.value === index) return true;
          }
          return missing;
        };
        readers.set(rig, read);
      }
      return read(coordinate);
    };
  }
}

/** A missing surface needs a finding from the full solver for every coordinate. */
function* ties(rig: IAutoMovieResolvedRig): Generator<number | null, void> {
  for (const relation of rig.rig.relations ?? []) {
    if (relation.type !== "covered") continue;
    const cover = measureCover(rig, relation);
    if (typeof cover === "string") {
      yield null;
      return;
    }
    for (const link of walkBetweenLinks(rig, cover.a, cover.b)) {
      const { first, count } = rig.links[link]!;
      for (let k = 0; k < count; ++k) yield first + k;
    }
  }
  for (const { by } of rig.coordinates)
    if (by !== null) yield by.coordinate;
  for (const law of rig.couplings) yield* couplingCoordinates(rig, law);
}

/** The value between two others at which the comfort and the departure cost least together. */
function easiest(
  parts: readonly IComfortPart[],
  cost: number,
  from: number,
  low: number,
  high: number,
): number {
  const stay: number = Math.min(Math.max(from, low), high);
  // A joint that nothing draws away keeps its value to the last bit.
  if (parts.length === 0 || (stay === from &&
    slopeAt(parts, from) === 0))
    return stay;
  let best: number = stay;
  let least: number = Infinity;
  for (const { least: begin, most: end, origin, value, slope, bend } of parts) {
    const [below, above]: readonly [number, number] = [
      Math.max(low, begin),
      Math.min(high, end),
    ];
    if (below > above) continue;
    const at: number = Math.min(
      Math.max((cost * from + bend * origin - slope / 2) / (cost + bend), below),
      above,
    );
    const x: number = at - origin;
    const sum: number = value +
      (slope +
      bend * x) * x +
      cost * (at -
      from) * (at -
      from);
    if (sum < least) [best, least] = [at, sum];
  }
  return best;
}

/** How steeply the comfort rises at a value. */
function slopeAt(parts: readonly IComfortPart[], at: number): number {
  const part: IComfortPart | undefined = parts.find(
    ({ least, most }) => at >= least && at <= most,
  );
  return part === undefined
    ? 0
    : part.slope + 2 * part.bend * (at - part.origin);
}

const DEGREE: number = 180 / Math.PI;
