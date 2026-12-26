import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieStagingOpponentLimit,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { isCoupled } from "../joint-keeping/isCoupled";
import type { IComfortPart } from "../motion-measuring/IComfortPart";
import { ballOfSwing } from "../motion-measuring/ballOfSwing";
import { coordinateFreedomOf } from "../motion-measuring/coordinateFreedomOf";
import { nameCoordinate } from "../motion-measuring/nameCoordinate";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { askStatement } from "../statement-measuring/askStatement";
import { prepareComfort } from "./prepareComfort";

/**
 * Set one joint to the values that are stated for itself, without a search.
 *
 * The borders of all statements and the range leave one stretch of values, and the cost of a single unknown is a
 * row of squares. So its least there is known in closed form, and it is the answer of the whole solve.
 *
 * @returns `null` where a search has to decide: when anything else is asked, when no value serves all of it, when
 *   other joints or the border of a ball hang on it, or when rates are wanted.
 */
export function settleJoint(
  props: Pick<
    AutoMovieKinematicsPoseSolve.IProps,
    "staging" | "part" | "second" | "side" | "seconds" | "near" | "costs" | "habits"
  >,
): AutoMovieKinematicsPoseSolve.ISolved | null {
  const { staging, part, near } = props;
  const [unknown, ...others] = part.unknowns;
  if (unknown === undefined || others.length > 0 || unknown.root || unknown.coordinates.length !== 1) return null;
  const { body } = unknown;
  const coordinate: number = unknown.coordinates[0]!;
  const { id, rig } = staging.bodies[body]!;
  const start: IAutoMovieResolvedPose.IBody | undefined = near.bodies.find((one) => one.body === body);
  if (start === undefined || (start.velocity !== null && start.rates !== null) || isTied(rig, coordinate)) return null;

  const room: Room.IRigRoom = Room.roomOf(rig, coordinate, start.values);
  let [low, high]: readonly [number, number] = [room.least, room.most];
  const statements: readonly number[] = [...part.statements].sort(
    (a, b) => (staging.statements[a]!.rank ?? 0) - (staging.statements[b]!.rank ?? 0) || a - b,
  );
  const findings: StagedFinding[] = [];
  for (const number of statements) {
    if (staging.statements[number]!.statement.type !== "goal") return null;
    const asks: ReturnType<typeof askStatement> = askStatement({ ...props, ways: [], moved: [] }, number, findings);
    const ask = asks[0];
    if (asks.length !== 1 || ask?.type !== "measure" || ask.reader.type !== "coordinate") return null;
    const { use } = ask.reader;
    if (use.body !== body || use.coordinates.length !== 1 || use.coordinates[0] !== coordinate) return null;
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
  if (isBeyond(rig, coordinate, values)) return null;

  const limits: IAutoMovieStagingOpponentLimit[] = [];
  const slope: number = slopeAt(parts, value) + 2 * cost * (value - from);
  if (slope === 0 ? false : value === (slope > 0 ? room.least : room.most))
    limits.push({ type: "limit", body: id, part: nameCoordinate(rig, coordinate), field: "range", limit: { value, unit } });
  return {
    pose: { bodies: [{ ...start, values, velocity: null, rates: null }] },
    answers: statements.map((statement) => ({
      statement, pair: -1, part: null, outcome: { type: "met", remains: { value: 0, unit }, by: "samples" },
    })),
    limits,
    rounds: 0,
    stopped: "settled",
    eased: true,
  };
}

/** Whether another joint takes its value from this one, or gives it one. */
function isTied(rig: IAutoMovieResolvedRig, coordinate: number): boolean {
  return isCoupled(rig, coordinate) ||
    rig.couplings.some(({ type }) => type !== "sum" && type !== "table");
}

/** Whether a joint stands beyond the border that both directions of a swing share. */
function isBeyond(rig: IAutoMovieResolvedRig, coordinate: number, values: Float64Array): boolean {
  const { motion } = rig.coordinates[coordinate]!;
  if (motion !== "swing-x" && motion !== "swing-y") return false;
  const first: number = motion === "swing-x" ? coordinate : coordinate - 1;
  const bounds: Room.ISwingBounds = { x: Room.roomOf(rig, first, values), y: Room.roomOf(rig, first + 1, values) };
  return Room.swingOf(ballOfSwing(rig, first), bounds, values[first]!, values[first + 1]!).share > 1;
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
  if (parts.length === 0 || (stay === from && slopeAt(parts, from) === 0)) return stay;
  let best: number = stay;
  let least: number = Infinity;
  for (const { least: begin, most: end, origin, value, slope, bend } of parts) {
    const [below, above]: readonly [number, number] = [Math.max(low, begin), Math.min(high, end)];
    if (below > above) continue;
    const at: number = Math.min(Math.max((cost * from + bend * origin - slope / 2) / (cost + bend), below), above);
    const x: number = at - origin;
    const sum: number = value + (slope + bend * x) * x + cost * (at - from) * (at - from);
    if (sum < least) [best, least] = [at, sum];
  }
  return best;
}

/** How steeply the comfort rises at a value. */
function slopeAt(parts: readonly IComfortPart[], at: number): number {
  const part: IComfortPart | undefined = parts.find(({ least, most }) => at >= least && at <= most);
  return part === undefined ? 0 : part.slope + 2 * part.bend * (at - part.origin);
}

const DEGREE: number = 180 / Math.PI;
