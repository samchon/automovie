import {
  AutoMovieGeometryMotionSampling,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { prepareStatementPose } from "../least-work/prepareStatementPose";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IFollowedTie } from "./IFollowedTie";
import type { ITieGround } from "./ITieGround";
import { groundTieAt } from "./groundTieAt";
import { polynomialCatches } from "./polynomialCatches";
import { prepareTieGround } from "./prepareTieGround";
import { readMembers } from "./readMembers";
import { remembersTie } from "./remembersTie";
import { tieBegin } from "./tieBegin";
import { tieCuts } from "./tieCuts";

/**
 * Follow a stated tie through a movement as it is, or give `null` for a statement that is no tie,
 * or one that remembers nothing.
 *
 * Prepare a history of coordinate crossings, turns and knots. Directions and nonlinear
 * catches also follow the displayed movement. Each query reads the last state strictly
 * before it, so an engagement cannot bind the pose that caused it.
 *
 * What it gives is a sentence where the movement leaves something open.
 */
export function followTie(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads" | "pieces" | "tracks">,
  number: number,
  given?: ITieGround | null,
  until?: number,
): IFollowedTie | null {
  const { staging, schedule: { seconds }, tracks = [] } = props;
  const resolved = staging.statements[number]!;
  if (resolved.statement.type !== "coupling") return null;
  const prepared: ITieGround | null =
    given ?? prepareTieGround(staging, number);
  if (prepared === null || !remembersTie(prepared)) return null;
  const { tie } = prepared;
  const { rig, past } = tie;
  const start: number = seconds[resolved.from]!;
  const begin: number = tieBegin(staging, seconds, number);
  const finds: boolean = rig.couplings.some(
    (one) => "engaged" in one && one.engaged === true,
  );
  const conditions: readonly IAutoMovieResolvedRig.ICondition[] = rig.couplings.flatMap(
    (one) => ("while" in one && one.while) || [],
  );

  const poseAt: ReturnType<typeof prepareStatementPose> = prepareStatementPose(
    props,
    number,
  );
  const membersAt = (
    second: number,
    side: AutoMovieCompilerSide,
    around: Float64Array | null,
  ): IMembers | string => {
    const stood = poseAt(second, side);
    if (typeof stood === "string") return stood;
    const { ground, ask, findings } = groundTieAt(prepared, {
      staging,
      second,
      side,
      seconds,
      kept: stood.kept,
      tracks,
      tied: null,
      reading: { around },
    });
    const readFindings: StagedFinding[] = [];
    const scene: IMeasuringScene | null = ask &&
      sweepScene(ground, stood.pose, []);
    const read = ask && scene && readMembers(scene, ask, number, readFindings);
    return read
      ? { values: read.value, scene: scene!, findings }
      : (findings[0]?.reason ?? readFindings[0]?.reason ?? "The members of the tie cannot be read.");
  };
  const valuesAt = (
    second: number,
    side: AutoMovieCompilerSide,
    around: Float64Array | null,
  ): Float64Array | string => {
    const read: IMembers | string = membersAt(second, side, around);
    return typeof read === "string" ? read : read.values;
  };
  const carry = (
    before: AutoMovieGeometryRigRoomOperations.ITieState | null,
    values: Float64Array,
  ): AutoMovieGeometryRigRoomOperations.ITieState =>
    AutoMovieGeometryRigRoomOperations.carryTies(rig, before === null ? null : [before], values, past)[0]!;

  /** The values on the straight way between two instants from which on every condition is met. */
  const metBetween = (from: Float64Array, to: Float64Array): Float64Array => {
    const share: number = conditions.reduce(
      (most, { coordinate, ...range }): number => {
        const [begin, end]: readonly [number, number] = [
          from[coordinate]!,
          to[coordinate]!,
        ];
        const bound: number = Math.min(range.most, Math.max(range.least, begin));
        return bound === begin || end === begin
          ? most
          : Math.min(1, Math.max(most, (bound - begin) / (end - begin)));
      },
      0,
    );
    const met: Float64Array = from.map(
      (value, index) => value + share * (to[index]! - value),
    );
    for (const { coordinate, least, most } of conditions)
      met[coordinate] = Math.min(most, Math.max(least, met[coordinate]!));
    return met;
  };

  /** Go on from one instant to a later one, with the place at which the tie engages between them. */
  const go = (from: IInstant, second: number): IInstant | string => {
    const values: Float64Array | string = valuesAt(second, "left", from.values);
    if (typeof values === "string") return values;
    const state: AutoMovieGeometryRigRoomOperations.ITieState = carry(from.state, values);
    return finds && state.engaged && !from.state.engaged
      ? {
          second,
          values,
          state: carry(
            carry(from.state, metBetween(from.values, values)),
            values,
          ),
        }
      : { second, values, state };
  };

  const end: number = seconds[resolved.to]!;
  const limit: number = Math.min(end, until ?? end);
  const ordinary = tieCuts(
    props.pieces,
    tie,
    conditions,
    { start, end },
    until,
  );
  const { cuts, knots, pawl } = ordinary.pawl ? ordinary :
    polynomialCatches(props, tie, { start, end }, limit, ordinary, valuesAt) ?? ordinary;
  const steps: Set<number> = new Set(cuts.filter((second) => second < limit));
  if (pawl === null && (tie.members.some((member) => member.type === "direction") ||
      rig.couplings.some((one) => "oneWay" in one && one.oneWay !== undefined)))
    for (let frame: number = 1;; ++frame) {
      const at: number = start +
        frame * AutoMovieGeometryMotionSampling.FRAME_STEP;
      if (at >= limit) break;
      steps.add(at);
    }
  const known: IInstant[] = [];
  const history = (): { readonly second: number; readonly missing: string } | null => {
    let values: Float64Array | string = valuesAt(begin, "right", null);
    const count: number = Math.ceil(
      (start - begin) / AutoMovieGeometryMotionSampling.FRAME_STEP,
    );
    for (
      let step: number = 1;
      step <= count && typeof values !== "string";
      ++step
    )
      values = valuesAt(
        step === count ? start : begin + step * AutoMovieGeometryMotionSampling.FRAME_STEP,
        "right",
        values,
      );
    if (typeof values === "string") return { second: begin, missing: values };
    known.push({ second: start, values, state: carry(null, values) });
    for (const second of [...steps].sort((a, b) => a - b)) {
      const next: IInstant | string = go(known.at(-1)!, second);
      if (typeof next === "string") return { second, missing: next };
      if (knots.has(second)) {
        // A jump takes its right-hand value directly. Interpolating through it
        // would invent a pose between the two sides of the knot.
        const right = valuesAt(second, "right", next.values);
        if (typeof right === "string") return { second, missing: right };
        known.push({ second, values: right, state: carry(next.state, right) });
      } else known.push(next);
    }
    return null;
  };
  const fault = history();

  const look: IFollowedTie["look"] = (second, side) => {
    if (fault !== null && (known.length === 0 || fault.second < second))
      return fault.missing;
    let low: number = 0;
    let high: number = known.length;
    while (low + 1 < high) {
      const mid: number = (low + high) >> 1;
      if (known[mid]!.second < second) low = mid;
      else high = mid;
    }
    const last = known[low]!;
    const members: IMembers | string = membersAt(second, side, last.values);
    if (typeof members === "string") return members;
    const { scene, findings } = members;
    const isFirst: boolean = second <= start;
    const now: AutoMovieGeometryRigRoomOperations.ITieState = carry(
      isFirst ? null : last.state,
      members.values,
    );
    let state: AutoMovieGeometryRigRoomOperations.ITieState = !now.engaged
      ? now
      : !isFirst && last.state.engaged
        ? last.state
        : finds
          ? OFF
          : { ...now, caught: null };
    if (pawl !== null && !isFirst && last.state.engaged && now.engaged) {
      // Between cuts the sum is monotone. The left limit therefore accounts for
      // every tooth passed, even when a single cubic runs through many teeth.
      const left = side === "right" && knots.has(second)
        ? valuesAt(second, "left", last.values)
        : members.values;
      if (typeof left === "string") return left;
      const reached = left === members.values ? now : carry(last.state, left);
      if (reached.engaged && reached.caught !== last.state.caught) {
        const { sign, pitch } = pawl.oneWay!;
        const caught: number = reached.caught!;
        // The first touch of a tooth may only bind a later pose.
        state = pitch > 0 && sign * (AutoMovieGeometryRigRoomOperations.slackOf(rig, pawl, left).value - reached.at - caught) <= 0
          ? { ...reached, caught: caught - sign * pitch }
          : reached;
      }
    }
    return {
      tied: { statement: number, state, values: last.values },
      scene,
      findings,
    };
  };
  const readTie = (
    second: number,
    side: AutoMovieCompilerSide,
  ): AutoMovieKinematicsStatementMeasuring.ITied | string => {
    const seen: ReturnType<typeof look> = look(second, side);
    return typeof seen === "string" ? seen : seen.tied;
  };
  return Object.assign(readTie, { look, ground: prepared, cuts });
}

/** What a tie ties on one pose. */
interface IMembers extends Pick<IFollowedTie.ILook, "scene" | "findings"> {
  /** One value for each member, with whole turns counted. */
  readonly values: Float64Array;
}

/** A tie at one second of a movement. */
interface IInstant {
  /** The second. */
  readonly second: number;

  /** The values of its members, with whole turns counted. */
  readonly values: Float64Array;

  /** What it remembers. */
  readonly state: AutoMovieGeometryRigRoomOperations.ITieState;
}

/** A tie that asks for nothing. */
const OFF: AutoMovieGeometryRigRoomOperations.ITieState = { engaged: false, at: 0, caught: null };
