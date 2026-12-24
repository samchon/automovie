import {
  AutoMovieGeometryMotionSampling,
  AutoMovieGeometryRigRoomOperations as Room,
} from "@automovie/geometry";
import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { poseStatement } from "../least-work/poseStatement";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { prepareGround } from "../statement-measuring/prepareGround";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IStatedTie } from "./IStatedTie";
import { readMembers } from "./readMembers";
import { resolveTie } from "./resolveTie";
import { tieBegin } from "./tieBegin";

/**
 * Follow a stated tie through a movement as it is, or give `null` for a statement that is no tie,
 * or one that remembers nothing.
 *
 * The movement is read once for each picture from the begin on, and no further than the second
 * that is asked. What a tie remembers there is what it found before: a tie that engages at this
 * very second takes the values as they are, and one that goes one way is held where it was
 * caught at the picture before. So the pose of that second is never bound by itself. The second at which
 * a tie engages is narrowed to the tolerance of time, and one that lets go and engages again
 * within one picture is passed over.
 *
 * What it gives is a sentence where the movement leaves something open.
 */
export function followTie(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads" | "pieces" | "tracks">,
  number: number,
): ((
  second: number,
  side: AutoMovieCompilerSide,
) => AutoMovieKinematicsStatementMeasuring.ITied | string) | null {
  const { staging, schedule: { seconds }, tracks = [] } = props;
  const resolved = staging.statements[number]!;
  const { statement } = resolved;
  if (statement.type !== "coupling") return null;
  const tie: IStatedTie = resolveTie(staging, { ...resolved, statement });
  const counts: boolean = tie.members.some(
    (one) => one.type === "direction" && one.direction >= 3,
  );
  if (!tie.changes && !counts) return null;
  const { rig, past } = tie;
  const start: number = seconds[resolved.from]!;
  const begin: number = tieBegin(staging, seconds, number);
  const { time } = staging.staging.tolerance;
  const finds: boolean = rig.couplings.some(
    (one) => "engaged" in one && one.engaged === true,
  );

  const valuesAt = (
    second: number,
    side: AutoMovieCompilerSide,
    around: Float64Array | null,
  ): Float64Array | string => {
    const stood = poseStatement(props, number, second, side);
    if (typeof stood === "string") return stood;
    const findings: StagedFinding[] = [];
    const ground = prepareGround(
      {
        staging,
        second,
        side,
        seconds,
        kept: stood.kept,
        ways: [],
        moved: [],
        tied: [{ statement: number, state: OFF, values: new Float64Array(tie.members.length) }],
        solids: null,
        bases: null,
        tracks,
      },
      [number],
    );
    const ask: StatementAsk | undefined = ground.asks.get(number)![0];
    const read = ask?.type === "tie"
      ? readMembers(
          sweepScene(ground, stood.pose, []),
          { ...ask, around },
          number,
          findings,
        )
      : null;
    return (
      read?.value ??
      [...ground.findings, ...findings][0]?.reason ??
      "The members of the tie cannot be read."
    );
  };
  const carry = (
    before: Room.ITieState | null,
    values: Float64Array,
  ): Room.ITieState =>
    Room.carryTies(rig, before === null ? null : [before], values, past)[0]!;

  /** Go on from one instant to a later one, with the place at which the tie engages between them. */
  const go = (from: IInstant, second: number): IInstant | string => {
    const values: Float64Array | string = valuesAt(second, "left", from.values);
    if (typeof values === "string") return values;
    const state: Room.ITieState = carry(from.state, values);
    if (!finds || !state.engaged || from.state.engaged)
      return { second, values, state };
    let [low, high]: [IInstant, IInstant] = [from, { second, values, state }];
    while (high.second - low.second > time) {
      const middle: number = (low.second + high.second) / 2;
      if (middle <= low.second || middle >= high.second) break;
      const read: Float64Array | string = valuesAt(middle, "left", low.values);
      if (typeof read === "string") return read;
      const there: IInstant = {
        second: middle,
        values: read,
        state: carry(low.state, read),
      };
      if (there.state.engaged) high = there;
      else low = there;
    }
    return { second, values, state: carry(high.state, values) };
  };

  /** What was reached at the begin of the count, at that of the tie and at each picture behind it. */
  const known: IInstant[] = [];
  /** The last known instant before a second, or the first one. */
  const before = (second: number): IInstant | string => {
    if (known.length === 0) {
      let values: Float64Array | string = valuesAt(begin, "right", null);
      const steps: number = Math.ceil((start - begin) / AutoMovieGeometryMotionSampling.FRAME_STEP);
      for (let step: number = 1; step <= steps && typeof values !== "string"; ++step)
        values = valuesAt(
          step === steps ? start : begin + step * AutoMovieGeometryMotionSampling.FRAME_STEP,
          "right",
          values,
        );
      if (typeof values === "string") return values;
      known.push({ second: start, values, state: carry(null, values) });
    }
    while (start + known.length * AutoMovieGeometryMotionSampling.FRAME_STEP < second) {
      const next: IInstant | string = go(
        known.at(-1)!,
        start + known.length * AutoMovieGeometryMotionSampling.FRAME_STEP,
      );
      if (typeof next === "string") return next;
      known.push(next);
    }
    let last: number = Math.min(
      known.length - 1,
      Math.max(0, Math.ceil((second - start) / AutoMovieGeometryMotionSampling.FRAME_STEP)),
    );
    while (last > 0 && known[last]!.second >= second) --last;
    return known[last]!;
  };

  return (second, side) => {
    const last: IInstant | string = before(second);
    if (typeof last === "string") return last;
    const values: Float64Array | string = valuesAt(second, side, last.values);
    if (typeof values === "string") return values;
    const isFirst: boolean = second <= start;
    const now: Room.ITieState = carry(isFirst ? null : last.state, values);
    const state: Room.ITieState = !now.engaged
      ? now
      : !isFirst && last.state.engaged
        ? last.state
        : finds
          ? OFF
          : { ...now, caught: null };
    return { statement: number, state, values: last.values };
  };
}

/** A tie at one second of a movement. */
interface IInstant {
  /** The second. */
  readonly second: number;

  /** The values of its members, with whole turns counted. */
  readonly values: Float64Array;

  /** What it remembers. */
  readonly state: Room.ITieState;
}

/** A tie that asks for nothing. */
const OFF: Room.ITieState = { engaged: false, at: 0, caught: null };
