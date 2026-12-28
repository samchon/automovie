import { AutoMovieGeometryRigRoomOperations as Room } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { prepareStatementPose } from "../least-work/prepareStatementPose";
import { straysAcross } from "../least-work/straysAcross";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { ITieGround } from "./ITieGround";
import { groundTieAt } from "./groundTieAt";
import { prepareTieGround } from "./prepareTieGround";
import { readMembers } from "./readMembers";
import { remembersTie } from "./remembersTie";
import { tieTolerance } from "./tieTolerance";

/**
 * List the seconds between which what a stated coupling ties goes around the corners of its tables, rising.
 *
 * A table is linear between its rows, so what follows it changes its rate at once when the leader
 * passes a row at which the slope changes. No cubic does that. It goes around the corner between a second
 * before the row and one after it. A cubic over `t` seconds misses a jump `j` of the rate in
 * its middle by `j t / 8`, so the time around the corner is chosen to miss half of the tolerance.
 * At a row that lies at an end of the time one rate stands for both sides. A cubic that sets off with
 * a rate that is wrong by `j` misses `4 j t / 27`, so there one second beside the end is enough.
 *
 * The leader is read at both ends and at the worst second. A corner that it passes and comes back to
 * between two of these is not seen. One that a cubic over all of the time could follow is left out,
 * and so is a tie that remembers something, because its values depend on the movement before.
 *
 * @param number Number of the statement. One that is no coupling has no corners.
 * @param within The time. Its ends are not listed.
 * @param worst A second within it at which most is missed.
 * @param apart Least spacing between solved seconds in the span.
 */
export function tieCorners(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads" | "pieces" | "tracks">,
  number: number,
  { start, end }: IAutoMovieMotionInterval,
  worst: number,
  apart: number = 0,
): readonly number[] {
  const { staging, schedule: { seconds }, tracks = [] } = props;
  const prepared: ITieGround | null = prepareTieGround(staging, number);
  if (prepared === null || !prepared.valid || remembersTie(prepared)) return [];
  const { tie } = prepared;
  const law = tie.rig.couplings[0] as IAutoMovieResolvedRig.ISum | IAutoMovieResolvedRig.ITable;
  const tables: readonly ILed[] = tablesOf(law);
  if (tables.length === 0) return [];

  const poseAt: ReturnType<typeof prepareStatementPose> = prepareStatementPose(
    props,
    number,
  );
  const findings: StagedFinding[] = [];
  const readAt = (second: number): IInstant | null => {
    const side = second === end ? "left" : "right";
    const stood = poseAt(second, side);
    if (typeof stood === "string") return null;
    const { ground, ask } = groundTieAt(prepared, {
      staging,
      second,
      side,
      seconds,
      kept: stood.kept,
      tracks,
      tied: null,
      reading: { around: null },
    });
    const scene = ask && sweepScene(ground, stood.pose, []);
    const read = ask && scene && readMembers(scene, ask, number, findings);
    return read && { second, values: read.value };
  };

  const allowed: number = tieTolerance(tie, law);
  const found: Set<number> = new Set();
  const instants: readonly (IInstant | null)[] = [start, worst, end].map(
    readAt,
  );
  for (let index: number = 1; index < instants.length; ++index) {
    const [first, last] = [instants[index - 1]!, instants[index]!];
    if (first === null || last === null) continue;
    for (const { leader, ...rows } of tables)
      for (
        const level of
        levelsBetween(rows, first.values[leader]!, last.values[leader]!)
      ) {
        const passed = pass(first, last, leader, level);
        if (passed === null) continue;
        const { second, values, rate } = passed;
        // One at an end of the time is judged there.
        if (
          Math.min(second - start, end - second) <=
          staging.staging.tolerance.time
        )
          continue;
        const slope = Room.slackOf(tie.rig, law, values).slopes.find(
          (one) => one.leader === leader,
        );
        const jump: number = slope === undefined
          ? 0
          : Math.abs((slope.growing - slope.falling) * rate) / allowed;
        if (
          !straysAcross({ rate: jump, acceleration: 0 }, end - start, (second - start) / (end - start))
        )
          continue;
        // Keep the row in the middle if the two solves would be too close.
        // Dropping just the outgoing one leaves an entire uncut cubic past
        // the row with the incoming rate. Guard subtraction at large times.
        const radius = Math.max(2 / jump, apart / 2);
        const padding = second + radius - (second - radius) < apart
          ? Number.EPSILON * Math.max(1, Math.abs(second), radius)
          : 0;
        for (const one of [second - (radius + padding), second + (radius + padding)])
          if (start < one && one < end) found.add(one);
      }
  }
  // What stands at a row at an end of the time may have the rate of the other side of it there.
  const { time } = staging.staging.tolerance;
  if (end - start > time)
    for (const [second, into] of [[start, 1], [end, -1]] as const) {
      const own: IInstant | null = instants.find((one) => one?.second === second) ??
        null;
      const beside: IInstant | null = own && readAt(second + into * time);
      if (own === null || beside === null) continue;
      const isAtRow: boolean = tables.some(({ leader, ...rows }) => {
        const value: number = own.values[leader]!;
        const way: number = Math.abs(beside.values[leader]! - value);
        return levelsBetween(rows, value - way, value + way).size > 0;
      });
      if (!isAtRow) continue;
      const slack = ({ values }: IInstant): number => Room.slackOf(
        tie.rig,
        law,
        values,
      ).value;
      const jump: number = Math.abs(slack(beside) - slack(own)) /
        time /
        allowed;
      if (straysAcross({ rate: jump, acceleration: 0 }, end - start, 0))
        found.add(second + (into * 27) / (8 * jump));
    }
  return [...found].sort((a, b) => a - b);

  /** Where a leader passes a value between two instants, with all values there and its rate. */
  function pass(
    from: IInstant,
    to: IInstant,
    leader: number,
    level: number,
  ): (IInstant & { readonly rate: number }) | null {
    const rises: boolean = to.values[leader]! > from.values[leader]!;
    let [low, high]: [IInstant, IInstant] = [from, to];
    while (high.second - low.second > staging.staging.tolerance.time) {
      const middle: IInstant | null = readAt((low.second + high.second) / 2);
      if (middle === null) return null;
      if (middle.values[leader]! < level === rises) low = middle;
      else high = middle;
    }
    const time: number = high.second - low.second;
    const way: number = high.values[leader]! - low.values[leader]!;
    if (way === 0) return null;
    const share: number = (level - low.values[leader]!) / way;
    const values: Float64Array = low.values.map(
      (value, index) => value + share * (high.values[index]! - value),
    );
    values[leader] = level;
    return { second: low.second + share * time, values, rate: way / time };
  }
}

/** The values of the rows to which the leader comes on its way from one value to another one, each round of them. */
export function levelsBetween(
  { rows, repeats }: IAutoMovieResolvedRig.IRows,
  from: number,
  to: number,
): ReadonlySet<number> {
  const [least, most]: readonly [number, number] = [
    Math.min(from, to),
    Math.max(from, to),
  ];
  const round: number = repeats ? rows[rows.length - 2]! - rows[0]! : 0;
  const levels: Set<number> = new Set();
  for (let row: number = 0; row < rows.length; row += 2) {
    const at: number = rows[row]!;
    const [first, last]: readonly [number, number] = round === 0
      ? [0, 0]
      : [Math.ceil((least - at) / round), Math.floor((most - at) / round)];
    for (let turn: number = first; turn <= last; ++turn) {
      const level: number = at + turn * round;
      if (level !== from && least <= level && level <= most) levels.add(level);
      if (turn + 1 === turn) break;
    }
  }
  return levels;
}

/** The tables of a law with the member that leads each of them. */
function tablesOf(
  law: IAutoMovieResolvedRig.ISum | IAutoMovieResolvedRig.ITable,
): readonly ILed[] {
  if (law.type === "table")
    return [{ leader: law.leader, rows: law.rows, repeats: law.repeats === true }];
  return (law.tables ?? []).flatMap((table, slot) => (table === null
    ? []
    : [{ leader: law.coordinates[slot]!, ...table }]));
}

/** A table with the number of the member that leads it. */
interface ILed extends IAutoMovieResolvedRig.IRows {
  readonly leader: number;
}

/** The members at one second. */
interface IInstant {
  readonly second: number;

  /** One value for each member. */
  readonly values: Float64Array;
}
