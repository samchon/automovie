import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionTrack,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { prepareAgreement } from "../agreed-timing/prepareAgreement";
import type { IHumanAction } from "../human-action/IHumanAction";
import { supportExit } from "../human-support/supportExit";
import { motionFailure } from "../motion/motionFailure";
import type { IEntityClock } from "../movement/IEntityClock";
import { prepareMovementClock } from "../movement/prepareMovementClock";
import { executeProgram } from "../program/executeProgram";
import { prepareFlightLaws } from "../projectile-flight/prepareFlightLaws";
import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPerformanceTiming } from "./IPerformanceTiming";
import type { IPlacedTrack } from "./IPlacedTrack";
import { prepareComposition } from "./prepareComposition";
import type { registerPhaseClock } from "./registerPhaseClock";
import { resolveInstant } from "./resolveInstant";

export function placeAction(
  context: Context,
  clock: ReturnType<typeof registerPhaseClock>,
  call: IPerformanceCall,
  start: number,
  prior: Pick<IPerformanceTiming, "actions" | "cues" | "interactions">,
  tracks: IPlacedTrack[] = [],
  entities: IPerformanceTiming.IEntity[] = [],
  humans: IHumanAction[] = [],
  agree?: ReturnType<typeof prepareAgreement>,
  previous: readonly IHumanAction[] = humans,
): IAutoMovieResult<readonly Reader.IAction[], Registry.IRelative<string>, null> {
  const { performer, action, program } = call;
  const rows: Reader.IAction[] = [];
  const emitted: IAutoMovieMotionEmitOutput[] = [];
  const errors: Registry.IRelative<string>[] = [];
  let cursor: number = start;
  function append(
    occurrence: IAutoMovieMotionOccurrence,
    end: number,
    instants: readonly Reader.IAnchor[],
    events: readonly Reader.IAnchor[],
    decisive?: string,
  ): void {
    const anchors: Reader.IAnchor[] = instants.map(({ name, filmSecond }) => ({ name, filmSecond: cursor + filmSecond }));
    rows.push({
      performer, action: action.id, occurrence, program: program.id,
      role: action.role ?? null, overlay: action.overlay ?? null, entry: cursor,
      entryBase: null, exitBase: null, defaults: [], variations: [],
      interval: { start: cursor, end }, requested: action.duration,
      decisive: anchors.find((a) => a.name === decisive)?.filmSecond ?? null,
      instants: anchors, events: events.map(({ name, filmSecond }) =>
        ({ performer, anchor: action.id, occurrence, name, filmSecond: cursor + filmSecond })),
    });
    cursor = end;
  }
  const sources: Map<IAutoMovieMotionTrack, IPlacedTrack["command"]> = new Map();
  const pending: IPlacedTrack[] = [];
  const movements = new Map<IAutoMovieMotionMovementOutput, IEntityClock>();
  const placed = new Map<IAutoMovieMotionOccurrence, Omit<IHumanAction, "row">>();
  function travelEntry() {
    const preceding = previous.filter(({ row }) => row.performer === performer && !row.overlay &&
      row.interval.end <= cursor).sort((a, b) => b.row.interval.end - a.row.interval.end);
    for (const previous of preceding) {
      if (previous.travel) return previous.row.entry + ((previous.travelOffset ?? 0) + previous.travel.seconds)
        <= previous.row.interval.end ? previous.travel.exit : undefined;
      if (previous.parts.some((part) => part.type === "poseKeys" && (!part.props.channels ||
          part.props.channels.includes("root")))) return undefined;
    }
    return call.entry?.();
  }
  const pendingBodies: IEntityClock[] = [];
  const evaluateFlight = prepareFlightLaws();
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = executeProgram(program, action.bindings, {
    track: (track, command) => { sources.set(track, command); },
    evaluate(command, occurrence, input, slot) {
      if (command.type === "solve" && command.law.type === "movement") {
        const bound = input(command.law.movement);
        if (bound?.type !== "movement" || !("name" in bound) ||
            (bound.value.type !== "entity" && bound.value.type !== "vehicle" && bound.value.type !== "legged")) return null;
        const timeline = prepareMovementClock(bound.value);
        if (!timeline) return null;
        // This evaluation selects timing outputs only. Keep the clock on
        // the occurrence and leave the body demand to prepareEntityTracks.
        const output: IAutoMovieMotionMovementOutput = {
          type: "movement", occurrence, value: { success: true, value: { bodies: [] } },
        };
        movements.set(output, timeline);
        return output;
      }
      if (command.type !== "compose") return evaluateFlight(command, occurrence, input, slot);
      const human: ReturnType<typeof input> = input(command.input);
      if (human?.type !== "human" || human.performer !== performer) return null;
      const parameters: Record<string, number> = Object.create(null);
      for (const param of program.parameters) {
        if (param.type !== "seconds" || param.clock !== "duration") continue;
        const bound: ReturnType<typeof input> = input(param.name);
        if (bound?.type === "seconds") parameters[param.name] = bound.value;
      }
      const prepared: ReturnType<typeof prepareComposition> = prepareComposition(
        context, clock, command, human, occurrence,
        { start: cursor, parameters, cues: prior.cues, prior: prior.actions }, true, travelEntry, agree && { call, agree },
      );
      if (!prepared.success) {
        errors.push(...prepared.errors);
        return null;
      }
      const { output, clock: phases } = prepared.value;
      placed.set(occurrence, { cues: output.value.value?.cues, parts: prepared.value.parts, travel: prepared.value.travel,
        travelOffset: prepared.value.travelOffset });
      const part: IAutoMovieMotionHumanPrepared | null = output.value.value;
      if (part) append(occurrence, cursor + part.end, phases.instants,
        part.events.map((event) => ({ name: event.name, filmSecond: event.time })), part.decisive);
      return output;
    },
  }, (event) => emitted.push(event));
  if (errors.length) return { success: false, value: null, errors };
  if (!result.success) return motionFailure("motion.action", "parameter", action.id,
    result.errors[0]!.expected, result.errors[0]!.reason, result.errors[0]!.segments);
  let finish: number = cursor;
  for (const output of result.value)
    if (output.type === "movement") {
      const timeline = movements.get(output);
      if (!timeline || timeline.start < start || !Number.isFinite(timeline.end))
        return motionFailure("motion.movement", "timing", action.id, "a finite movement on the film clock",
          "The movement does not cover a finite action interval after entry.");
      cursor = timeline.start;
      const cues = timeline.instants.map((item) => ({ name: item.name, filmSecond: item.time - cursor }));
      append(output.occurrence, timeline.end, [
        { name: "start", filmSecond: 0 }, ...cues, { name: "end", filmSecond: timeline.end - cursor },
      ], cues);
      pendingBodies.push(timeline);
      finish = Math.max(finish, timeline.end);
    } else if (output.type === "track") {
      const command = sources.get(output.value);
      const { start: opening, end } = output.value;
      if (!command || opening < start) return motionFailure("motion.track", "timing", opening,
        "a selected film track at or after action entry", "The track begins before this action.");
      pending.push({ performer, action: action.id, start: opening, end, stop: end, command });
      const span: number = end - opening;
      cursor = opening;
      append(output.occurrence, end, [{ name: "start", filmSecond: 0 }, { name: "end", filmSecond: span }], []);
      finish = Math.max(finish, end);
    }
  cursor = finish;
  if (pending.length || pendingBodies.length) rows.sort((a, b) => a.interval.end - b.interval.end);
  if (!rows.length) {
    if (!emitted.length) return motionFailure("motion.action", "service", action.id,
      "an action with a timed output", "No selected output has a playback interval.");
    append(emitted[0]!.occurrence, emitted.reduce((end, e) => Math.max(end, e.time), start),
      emitted.map((e) => ({ name: e.name, filmSecond: e.time - start })), []);
  }
  if (emitted.length) {
    const first: Reader.IAction = rows[0]!;
    rows[0] = { ...first, events: [...first.events, ...emitted.map((event) => ({
      performer, anchor: action.id, occurrence: event.occurrence, name: event.name, filmSecond: event.time,
    }))] };
  }
  const duration: number = cursor - start;
  const requested: typeof action.duration = action.duration;
  if (!Number.isFinite(cursor) || duration < 0 || (requested && (
    !(requested.seconds >= 0 && Number.isFinite(requested.seconds)) ||
    (requested.policy === "exact" && duration !== requested.seconds) ||
    (requested.policy === "maximum" && duration > requested.seconds))))
    return motionFailure("motion.time.realize", "timing", duration, "a feasible action duration",
      "The realized phase clock violates the requested duration.", ["duration"]);
  const original = new Map(rows.map((row) => [row.occurrence, row.instants]));
  if (action.until) {
    const limit: number | null = action.until.type === "share" ? start + duration * action.until.ratio
      : action.until.type === "proximity" ? null : resolveInstant(prior, action.until);
    if (limit === null || limit < start || limit > cursor)
      return motionFailure("motion.schedule", "timing", action.id, "a cut on the action interval",
        "The interruption time is outside the action or lacks a witness.", ["until"]);
    for (let i: number = rows.length - 1; i >= 0; i--) {
      const row: Reader.IAction = rows[i]!;
      if (row.interval.start > limit) rows.pop();
      else if (row.interval.end > limit) rows[i] = {
        ...row, interval: { ...row.interval, end: limit },
        decisive: row.decisive !== null && row.decisive <= limit ? row.decisive : null,
        instants: [...row.instants.filter((a) => a.name !== "end" && a.filmSecond <= limit),
          { name: "end", filmSecond: limit }],
        events: row.events.filter((event) => event.filmSecond < limit),
      };
    }
  }
  const entry = prior.actions.filter((item) => item.performer === performer && item.overlay === null &&
    item.interval.end <= start).sort((a, b) => b.interval.end - a.interval.end)[0];
  let base: Reader.IAction["exitBase"] = entry ? entry.exitBase : "standing";
  for (const [index, row] of rows.entries()) {
    const human = placed.get(row.occurrence);
    if (!human) continue;
    const { parts, travel, travelOffset } = human;
    if (travel && (base !== "standing" || row.overlay !== null))
      return motionFailure("motion.travel", "base", row.action, "a standing walk",
        "Travel requires a standing base without another root controller.");
    const internal: Reader.IAction = { ...row, entryBase: base, instants: original.get(row.occurrence)! };
    const primary = parts[0];
    const kind = primary?.type;
    const exit: Reader.IAction["exitBase"] = primary?.type === "support" || primary?.type === "footwork"
      ? supportExit(primary, internal) : kind === "stand" || kind === "standingEntry" || kind === "enteredStanding" ? "standing"
      : kind === "kneel" ? "kneeling" : kind === "hang" ? "hanging" : base;
    // A pose contribution reports uses of its own. It cannot supply inputs to
    // a different law (for example a contact tolerance or a placement setback).
    const defaults: Reader.IAction["defaults"][number][] = [];
    for (const [index, part] of parts.entries()) if (part.type === "add") {
      for (const [ordinal, use] of (part.defaults ?? []).entries()) {
        const { source } = use;
        if (source.type === "provisional" || !(source.type === "cited" ? source.citation : source.formula).trim())
          return motionFailure("motion.action", "service", use.key, "a sourced pose contribution",
            "The bound default lacks evidence.", ["parts", index, "defaults", ordinal]);
        defaults.push(use);
      }
    }
    rows[index] = { ...row, entryBase: base, exitBase: exit, defaults };
    humans.push({ row: { ...internal, exitBase: exit }, cues: human.cues, parts, travel, travelOffset });
    base = exit;
  }
  const closing: number = rows[rows.length - 1]?.interval.end ?? start;
  for (const clock of pendingBodies) if (clock.start <= closing)
    entities.push({ performer, action: action.id, clock, stop: Math.min(closing, clock.end) });
  for (const item of pending) if (item.start <= closing)
    tracks.push({ ...item, stop: Math.min(closing, item.end) });
  return { success: true, value: rows };
}
