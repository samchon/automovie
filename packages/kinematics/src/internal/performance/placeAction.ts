import {
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionEmitOutput,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionOutput,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionPlan,
  IAutoMovieMotionTrack,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { prepareAgreement } from "../agreed-timing/prepareAgreement";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IAerialClock } from "../human-aerial/IAerialClock";
import { playLoop } from "../human-cycles/playLoop";
import { selectLoop } from "../human-cycles/selectLoop";
import { cutAction } from "../human-interruption/cutAction";
import type { IHumanSelection } from "../human-selection/IHumanSelection";
import { prepareHumanSelection } from "../human-selection/prepareHumanSelection";
import { supportExit } from "../human-support/supportExit";
import { swingExit } from "../human-swing/swingExit";
import { braceVariations } from "../human-bracing/braceVariations";
import { crawlGait } from "../floor-descent/crawlGait";
import { crawlInstants } from "../floor-descent/crawlInstants";
import { prepareTumbleClock } from "../floor-descent/prepareTumbleClock";
import { motionFailure } from "../motion/motionFailure";
import type { IEntityClock } from "../movement/IEntityClock";
import { preparePerformanceClock } from "./preparePerformanceClock";
import { executeProgram } from "../program/executeProgram";
import { prepareFlightLaws } from "../projectile-flight/prepareFlightLaws";
import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPerformanceTiming } from "./IPerformanceTiming";
import type { IPlacedTrack } from "./IPlacedTrack";
import { actionRootExit } from "./actionRootExit";
import { prepareComposition } from "./prepareComposition";
import type { registerPhaseClock } from "./registerPhaseClock";
import { rigSite } from "./retainedRigs";

export function placeAction(
  context: Context,
  clock: ReturnType<typeof registerPhaseClock>,
  call: IPerformanceCall,
  start: number,
  prior: Pick<IPerformanceTiming, "actions" | "cues" | "interactions" | "speech">,
  tracks: IPlacedTrack[] = [],
  entities: IPerformanceTiming.IEntity[] = [],
  humans: IHumanAction[] = [],
  agree?: ReturnType<typeof prepareAgreement>,
  previous: readonly IHumanAction[] = humans,
  successor?: IPerformanceCall,
  selection?: Pick<IHumanSelection, "performers" | "props" | "draw" | "against" | "beforeHands" | "handled" | "siteBone">,
  alignment?: { readonly targets: ReadonlyMap<string, number>; readonly leads: Map<string, number>; readonly bind: boolean },
  readPredecessor?: () => void,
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
    intercept?: IHumanAction["intercept"],
  ): void {
    // Preserve the original phase offset. Subtracting the film entry
    // back out of a rounded absolute time can change that offset.
    let pinned: Map<number, number> | undefined;
    if (alignment && !intercept && start === cursor) {
      for (const { name, filmSecond } of instants) {
        const target = alignment.targets.get(name);
        if (target === undefined) continue;
        if (!alignment.bind) alignment.leads.set(name, filmSecond);
        else if (filmSecond === alignment.leads.get(name) && target - filmSecond === cursor &&
            filmSecond > 0 && cursor + filmSecond < end && target < end) {
          // A + B may round differently from C even when C - B is A.
          // Use the authored clock for every alias of that interior key.
          (pinned ??= new Map()).set(filmSecond, target);
        }
      }
    }
    function absolute(name: string, second: number): number {
      if (intercept && second === intercept.clock.approach) return intercept.clock.caught;
      if (intercept && (name === "end" || second === intercept.clock.approach + intercept.give))
        return intercept.clock.secured;
      return pinned?.get(second) ?? cursor + second;
    }
    const anchors: Reader.IAnchor[] = instants.map(({ name, filmSecond }) => ({ name, filmSecond: absolute(name, filmSecond) }));
    rows.push({
      performer, action: action.id, occurrence, program: program.id,
      role: action.role ?? null, overlay: action.overlay ?? null, entry: cursor,
      entryBase: null, exitBase: null, defaults: [], variations: [],
      interval: { start: cursor, end }, requested: action.duration,
      decisive: anchors.find((a) => a.name === decisive)?.filmSecond ?? null,
      instants: anchors, events: events.map(({ name, filmSecond }) =>
        ({ performer, anchor: action.id, occurrence, name, filmSecond: absolute(name, filmSecond) })),
    });
    cursor = end;
  }
  const sources: Map<IAutoMovieMotionTrack, IPlacedTrack["command"]> = new Map();
  const pending: IPlacedTrack[] = [];
  const movements = new Map<IAutoMovieMotionMovementOutput, IEntityClock>();
  interface IPlacedHuman extends IHumanAction {
    readonly stanceDefaults?: Reader.IAction["defaults"];
    readonly policy: Pick<IAutoMovieMotionHumanPrepared, "family" | "interrupts">;
  }
  const placed: Map<IAutoMovieMotionOccurrence, IPlacedHuman> = new Map();
  let localRoot: IHumanAction | undefined;
  function movesRoot(item: IHumanAction): boolean {
    return !!item.tumble || !!item.travel || !!item.ladder || !!item.aerial || !!item.swing || item.parts.some((part) =>
      part.type === "brace" || part.type === "crawl" || part.type === "crawlDown" ||
      part.type === "lieDown" || part.type === "lieOn" || part.type === "tumble" || part.type === "standUp" || part.type === "answerForce" ||
      (part.type === "support" && !!part.props.keys?.length) || part.type === "poseKeys" &&
      (!part.props.channels || part.props.channels.includes("root"))) || isBorne(item);
  }
  /** Whether others bear this body and set it down in another place. */
  function isBorne({ parts }: IHumanAction): boolean {
    return parts.some((part) => part.type === "bearPerson" && part.props.role === "borne");
  }
  /** Where an action that moves the root leaves it, beside the bearers of a body that is set down. */
  function exitOf(item: IHumanAction): IAutoMovieRigidTransform | undefined {
    const second: number = item.row.interval.end;
    // Nobody bears another while being borne, so a bearer's own ride has ended before.
    return actionRootExit(item, call, errors, (id) => rootOf(id, second, (other) =>
      !isBorne(other) || other.row.interval.end < second));
  }
  /** Where a performer stands at a film second, by the last action that moved them. */
  function rootOf(
    id: string,
    second: number,
    admits: (item: IHumanAction) => boolean = () => true,
  ): IAutoMovieRigidTransform | undefined {
    if (id !== performer) selection?.beforeHands?.(id, second);
    function precedes(item: IHumanAction): boolean {
      return item.row.performer === id && item.row.overlay === null && item.row.interval.end <= second &&
        movesRoot(item) && admits(item);
    }
    const priorRoot: IHumanAction | undefined = localRoot && precedes(localRoot) ? localRoot : lastMatching(precedes);
    return priorRoot ? exitOf(priorRoot) : id === performer ? call.entry?.() : call.performerEntry?.(id);
  }
  /** The velocity and the spin that a flight or a swing hands on to what follows it. */
  function motionAtExit(item: IHumanAction): Pick<IAerialClock, "velocity" | "spin"> | undefined {
    const swung = swingExit(item);
    if (swung) return { velocity: swung.centre, spin: swung.spin };
    return item.aerial && item.row.instants.find((a) => a.name === "end")?.filmSecond === item.row.interval.end
      ? { velocity: item.aerial.velocity } : undefined;
  }
  function lastMatching(matches: (item: IHumanAction) => boolean): IHumanAction | undefined {
    for (let i = previous.length - 1; i >= 0; --i) {
      const item = previous[i]!;
      if (matches(item)) return item;
    }
    return undefined;
  }
  function incomingMotion(): ReturnType<typeof motionAtExit> {
    if (action.overlay !== undefined) return undefined;
    if (!rows.length) readPredecessor?.();
    const last: Reader.IAction | undefined = rows.at(-1);
    const before: IHumanAction | undefined = last ? placed.get(last.occurrence) :
      lastMatching(({ row }) => row.performer === performer && row.overlay === null &&
        row.action === prior.actions[0]?.action);
    return before && before.row.interval.end === cursor ? motionAtExit(before) : undefined;
  }
  function travelEntry(): IAutoMovieRigidTransform | undefined {
    if (!localRoot) readPredecessor?.();
    // The scheduler places each performer's base chain in order. A repeated
    // composition can already have moved the root within this same call.
    const priorRoot: IHumanAction | undefined = localRoot ?? lastMatching((item) =>
      item.row.performer === performer && item.row.overlay === null &&
      item.row.interval.end <= cursor && movesRoot(item));
    return priorRoot ? exitOf(priorRoot) : call.entry?.();
  }
  const pendingBodies: IEntityClock[] = [];
  const evaluateFlight = prepareFlightLaws();
  const result: ReturnType<IAutoMovieMotionPlan["bind"]> = executeProgram(program, action.bindings, {
    track: (track, command) => { sources.set(track, command); },
    evaluate: function evaluate(command, occurrence, input, slot, pass?: number): IAutoMovieMotionOutput | null {
      if (command.type === "solve" && command.law.type === "movement") {
        const bound = input(command.law.movement);
        if (bound?.type !== "movement" || !("name" in bound) ||
            (bound.value.type !== "entity" && bound.value.type !== "vehicle" && bound.value.type !== "legged" &&
              bound.value.type !== "leggedPose" && bound.value.type !== "leggedAct" && bound.value.type !== "leggedSpans")) return null;
        const timeline = preparePerformanceClock(bound.value, call.facts);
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
      if (human?.type !== "human" || !("performer" in human) || human.performer !== performer) return null;
      const parameters: Record<string, number> = Object.create(null);
      for (const param of program.parameters) {
        if (param.type !== "seconds" || param.clock !== "duration") continue;
        const bound: ReturnType<typeof input> = input(param.name);
        if (bound?.type === "seconds") parameters[param.name] = bound.value;
        else if (param.default !== undefined || action.bindings.some((item) => item.name === param.name))
          return null;
      }
      const state = selection && prepareHumanSelection({
          performer, action: action.id, occurrence, start: cursor,
          performers: selection.performers, draw: selection.draw,
          get props() { return selection.props; },
          against: selection.against, beforeHands: selection.beforeHands, handled: selection.handled,
          siteBone: selection.siteBone,
          spawn: (id) => id === performer ? call.entry?.() : call.performerEntry?.(id),
          body: call.bar,
          entry: (id) => id === performer ? travelEntry() : rootOf(id, cursor),
          station(id, site) {
            const found = call.facts?.stations.find((item) => item.id === id && item.site === site)
              ?? call.facts?.targets?.find((item) => item.id === id && item.site === site);
            if (found) return found.frame;
            const root = id === performer ? travelEntry() : rootOf(id, cursor);
            if (site === undefined) return root;
            const bar = id === performer ? call.bar?.() : call.performerBar?.(id);
            if (!bar?.rig.resolve || !bar.rig.skeleton || !root) return undefined;
            const bones = bar.bones ?? bar.rig.resolve({ skeleton: bar.rig.skeleton.id, root: null, joints: [...bar.joints] });
            const local = rigSite(bar.rig, bones, site);
            return local ? Rigid.prepareCompose(root)(local) : undefined;
          },
          get previous() {
            readPredecessor?.();
            return placed.size ? [...previous, ...placed.values()] : previous;
          },
        });
      if (pass === undefined) {
        const repeated: ReturnType<typeof selectLoop> = selectLoop(human.binding, () => state);
        if (!repeated.success) {
          errors.push(...repeated.errors);
          return null;
        }
        if (repeated.value) {
          const played = playLoop({ loop: repeated.value, call, prior, rows, placed, cursor: () => cursor, entry: travelEntry,
            play: (iteration) => evaluate(command,
              { ...occurrence, iterations: [...occurrence.iterations, iteration] }, input, slot, iteration) });
          if (!played.success) errors.push(...played.errors);
          return played.value;
        }
      }
      const prepared: ReturnType<typeof prepareComposition> = prepareComposition(
        context, clock, command, human, occurrence,
        { start: cursor, parameters, cues: prior.cues, prior: prior.actions }, true, travelEntry,
        agree && { call, agree, get incoming() { return incomingMotion(); } }, state);
      if (!prepared.success) {
        errors.push(...prepared.errors);
        return null;
      }
      const { output, clock: phases } = prepared.value;
      const part: IAutoMovieMotionHumanPrepared | null = output.value.value;
      if (part) {
        const turn = prepared.value.parts.find((p) => p.type === "tumble" && p.props.axis !== "long");
        const tumble = turn?.type === "tumble" ? prepareTumbleClock(turn, travelEntry(), call.bar?.()?.rig) : undefined;
        if (tumble && !tumble.success) {
          errors.push(...tumble.errors);
          return null;
        }
        const restore = prepared.value.parts.some((p) => p.type === "standUp" || p.type === "lieOn" ||
          (p.type === "support" && p.props.ends === "standing" &&
            (p.props.stances || p.props.contacts?.some((c) => c.effector.type === "foot"))));
        const crawl = prepared.value.parts.find((p) => p.type === "crawl");
        const slideStanding = prepared.value.aerial?.slide
          ? {
            position: {
              x: prepared.value.aerial.exit.position.x,
              y: prepared.value.aerial.slide.groundY,
              z: prepared.value.aerial.exit.position.z,
            },
            rotation: prepared.value.aerial.entry.rotation,
          }
          : undefined;
        const standingEntry = restore
          ? ((localRoot ?? lastMatching((item) => item.row.performer === performer &&
              item.row.overlay === null && item.row.interval.end <= cursor && movesRoot(item)))?.standingEntry ?? travelEntry())
          : slideStanding ?? (prepared.value.parts.some((p) => p.type === "lieDown" || p.type === "crawlDown" || p.type === "crawl" ||
              (p.type === "support" && p.props.keys?.length)) ? travelEntry() : undefined);
        const barEntry = call.facts?.bars?.some((item) => item.actor === performer && item.sites.some(({ name }) => name === "gripLeft")) &&
          prepared.value.parts.some((p) => p.type === "support" && !p.props.stances && p.props.keys?.length &&
            p.props.contacts?.some((c) => c.kind === "grip")) ? travelEntry() : undefined;
        const { intercept } = prepared.value;
        const marks = crawl?.type === "crawl" ? crawlInstants(crawl.props, phases.instants) : [];
        if (!marks) {
          errors.push(...motionFailure("motion.crawl", "timing", action.id, "whole cycles on a settled interval",
            "Supply a positive integer count and ordered entry, travel and exit times.").errors);
          return null;
        }
        append(occurrence, intercept?.clock.secured ?? cursor + part.end,
          marks.length ? [...phases.instants, ...marks].sort((a, b) => a.filmSecond - b.filmSecond) : phases.instants,
          part.events.map((event) => ({ name: event.name, filmSecond: event.time })).concat(marks), part.decisive, intercept);
        const item: IPlacedHuman = {
          family: part.family, eventSides: prepared.value.eventSides,
          opening: pass ? prepared.value.opening : undefined, mood: prepared.value.mood,
          tumble: tumble?.value,
          standingEntry, barEntry, intercept, row: rows[rows.length - 1]!, policy: part, cues: part.cues, parts: prepared.value.parts,
          travel: prepared.value.travel, travelOffset: prepared.value.travelOffset,
          ladder: prepared.value.ladder, score: prepared.value.score, stanceDefaults: prepared.value.stanceDefaults,
          step: prepared.value.step, aerial: prepared.value.aerial, swing: prepared.value.swing, force: prepared.value.force,
        };
        placed.set(occurrence, item);
        if (movesRoot(item)) localRoot = item;
      }
      return output;
    },
  }, (event) => emitted.push(event));
  if (errors.length) return { success: false, value: null, errors };
  if (!result.success) {
    const issue = result.errors[0]!;
    const refusal = motionFailure("motion.action", "parameter",
      typeof issue.value === "number" ? issue.value : action.id, issue.expected, issue.reason, issue.segments,
      issue.feasible ? { termination: "infeasible" } : undefined);
    if (!issue.axis) return refusal;
    const finding = { ...refusal.errors[0]!, axis: issue.axis, fix: issue.fix, feasible: issue.feasible ?? undefined };
    return { ...refusal, errors: [finding] };
  }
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
  const duration: number = cursor - start;
  const requested: typeof action.duration = action.duration;
  if (!Number.isFinite(cursor) || duration < 0 || (requested && (
    !(requested.seconds >= 0 && Number.isFinite(requested.seconds)) ||
    (requested.policy === "exact" && duration !== requested.seconds) ||
    (requested.policy === "maximum" && duration > requested.seconds))))
    return motionFailure("motion.time.realize", "timing", duration, "a feasible action duration",
      "The realized phase clock violates the requested duration.", ["duration"]);
  const clipped: boolean = action.until !== undefined || action.interruptedBy !== undefined;
  let carry: IHumanAction["carry"] | null = null;
  if (clipped) {
    const cut: ReturnType<typeof cutAction> = cutAction(context, call, rows, prior, start, cursor, placed, successor);
    if (!cut.success) return cut;
    carry = cut.value;
  }
  const closing: number = rows[rows.length - 1]!.interval.end;
  if (emitted.length) {
    const first: Reader.IAction = rows[0]!;
    const played: IAutoMovieMotionEmitOutput[] = clipped ? emitted.filter((event) => event.time < closing) : emitted;
    rows[0] = { ...first, events: [...first.events, ...played.map((event) => ({
      performer, anchor: action.id, occurrence: event.occurrence, name: event.name, filmSecond: event.time,
    }))] };
  }
  const entry = prior.actions.filter((item) => item.performer === performer && item.overlay === null &&
    item.interval.end <= start).sort((a, b) => b.interval.end - a.interval.end)[0];
  let base: Reader.IAction["exitBase"] = entry ? entry.exitBase : "standing";
  for (const [index, row] of rows.entries()) {
    const human = placed.get(row.occurrence);
    if (!human) continue;
    const { parts, travel, travelOffset, step, aerial, ladder } = human;
    // At spawn the named seat and both footrests on one carrier define
    // the entered support. The ride still admits the measured contacts.
    const ride = parts[0];
    if (!entry && index === 0 && row.overlay === null && ride?.type === "ride" && !ride.props.transfer &&
        (ride.props.posture === "seat" || ride.props.posture === "astride") && ride.props.site.type === "site" &&
        ride.props.site.entity !== undefined && ride.props.feet?.left.entity === ride.props.site.entity &&
        ride.props.feet.right.entity === ride.props.site.entity) base = "seated";
    if (human.tumble && (base !== "standing" || row.overlay !== null || travel || ladder || aerial))
      return motionFailure("motion.tumble", "base", row.action, "a standing root movement",
        "A transverse roll must start from standing and control the root.");
    if ((travel || ladder) && ((base !== "standing" && !(travel && base === "leaning")) || row.overlay !== null))
      return motionFailure(ladder ? "motion.climb" : "motion.travel", "base", row.action,
        "one standing root movement", "Travel requires a standing base without another root controller.");
    let intercept = human.intercept;
    if (!intercept) {
      const receive = parts.find((part) => part.type === "intercept");
      if (receive && typeof receive.props.after === "number") {
        // The stance owns this clock. Read its final pinned instants, so
        // aliases inherit the exact same film time as the impact cue.
        const caught = row.instants.find((item) => item.name === receive.props.time)?.filmSecond;
        const secured = row.interval.end;
        if (!(receive.props.after > 0 && receive.props.after < Infinity) || caught === undefined ||
            row.entry >= caught || caught >= secured || row.interval.end !== human.row.interval.end ||
            (receive.props.start !== undefined && receive.props.start !== "start") ||
            (receive.props.end !== undefined && receive.props.end !== "end"))
          return motionFailure("motion.intercept", "timing", row.action, "a placed approach and complete give",
            "The scheduled meeting must lie inside the uncut action.");
        intercept = { performer, action: row.action, occurrence: row.occurrence, start: row.entry,
          part: receive, give: secured - caught, clock: { approach: caught - row.entry, caught, secured } };
      }
    }
    if (intercept && row.interval.end !== intercept.clock.secured)
      return motionFailure("motion.intercept", "timing", row.action, "a complete catch and give",
        "An interrupted catch cannot claim the receiver's custody.");
    if ((parts[0]?.type === "swim" || parts[0]?.type === "immersed") && !entry && index === 0 && row.overlay === null) base = "immersed";
    // A fall that asks for an airborne entry finds the body in the air at spawn.
    if (parts[0]?.type === "entered" && parts[0].props.require?.base === "airborne" && !entry && index === 0 && row.overlay === null &&
        parts.some((part) => part.type === "flightFall")) base = "airborne";
    const internal: Reader.IAction = { ...row, entryBase: base, instants: human.row.instants };
    const primary = parts[0];
    const kind = primary?.type;
    let exit: Reader.IAction["exitBase"] = primary?.type === "support" || primary?.type === "footwork"
      ? supportExit(primary, internal) : kind === "stand" || kind === "standingEntry" || kind === "enteredStanding" ? "standing"
      : kind === "kneel" ? "kneeling" : kind === "hang" ? "hanging" : base;
    if (primary?.type === "swim" || primary?.type === "immersed") {
      if (row.overlay !== null || base !== "immersed")
        return motionFailure("motion.swim", "base", row.action, "an immersed entry",
          "Enter the water before starting an independent surface stroke.");
      exit = "immersed";
    }
    if (human.swing) {
      if (row.overlay !== null || base !== "hanging")
        return motionFailure("motion.swing", "base", row.action, "a hanging entry",
          "Take the bar or the rope with both hands before the swing.");
      const swing = parts.find((part) => part.type === "swing")!;
      exit = swing.props.release && internal.instants.some((a) => a.name === swing.props.end &&
        a.filmSecond <= row.interval.end) ? "airborne" : "hanging";
    }
    let variations: Reader.IAction["variations"] = row.variations;
    if (primary?.type === "brace") {
      if (row.overlay !== null || base !== "standing")
        return motionFailure("motion.brace", "base", row.action, "a standing entry",
          "Bracing must start from a standing base.");
      exit = "standing";
      const actorMeta = selection?.performers.find((entry) => entry.id === performer);
      variations = braceVariations(
        context.digest, performer, row.action, row.occurrence, actorMeta?.seed, actorMeta?.profile,
      );
    }
    if (primary?.type === "crawlDown" || primary?.type === "crawl") {
      if (row.overlay !== null || (base !== "standing" && base !== "kneeling" && base !== "crouched"))
        return motionFailure("motion.crawl", "base", row.action, "a standing, kneeling or crouched entry",
          "A crawl must carry the body on its own track.");
      const down = primary.type === "crawlDown" ? primary.props.end : primary.props.settled;
      if (internal.instants.some((a) => a.name === down && a.filmSecond <= row.interval.end)) {
        if (primary.type === "crawlDown") exit = "kneeling";
        else {
          const gait = crawlGait(primary.props);
          exit = gait.settledBase;
          if (gait.exitBase !== gait.settledBase &&
              internal.instants.some((a) => a.name === "end" && a.filmSecond <= row.interval.end))
            exit = gait.exitBase;
        }
      }
    }
    if (primary?.type === "scoot") {
      const off = internal.instants.find((item) => item.name === primary.props.times.seatOff);
      const down = internal.instants.find((item) => item.name === primary.props.times.seatContact);
      if (base !== "seated" || row.overlay !== null || !off || !down ||
          off.filmSecond >= down.filmSecond || down.filmSecond > row.interval.end)
        return motionFailure("motion.scoot", "base", row.action, "a seated transfer through seat contact",
          "Shift from a seated base and complete the transfer before leaving the seat.");
      exit = "seated";
    }
    if (primary?.type === "standUp") {
      const standing = internal.instants.find((item) => item.name === primary.props.times.standing);
      if (base !== "seated" || !standing || row.overlay !== null)
        return motionFailure("motion.standUp", "base", row.action, "a timed rise from a seat",
          "Rise from a seated base on an independent support clock.");
      if (standing.filmSecond <= row.interval.end) exit = "standing";
    }
    if (primary?.type === "ride" && primary.props.transfer) {
      const mount = primary.props.transfer.mode === "mount";
      if (base !== (mount ? "standing" : "seated") || row.overlay !== null ||
          row.interval.end !== human.row.instants.find((item) => item.name === "end")?.filmSecond)
        return motionFailure("motion.ride", "base", row.action, "an uninterrupted change of support",
          "Mount from standing and dismount from the seat.", ["props", "transfer"]);
      exit = mount ? "seated" : "standing";
    }
    if (primary?.type === "lieOn" && internal.instants.some((item) =>
      item.name === primary.props.times.at(-1) && item.filmSecond <= row.interval.end))
      exit = primary.props.rise ? "seated" : "lying";
    if (primary?.type === "lieDown")
      for (const stage of primary.props.route)
        if (internal.instants.some((item) => item.name === stage.time && item.filmSecond <= row.interval.end))
          exit = stage.posture.startsWith("sit") ? "seated" : stage.posture === "kneel" ? "kneeling" : "lying";
    if (ladder) {
      const done = internal.instants.find((a) => a.name === ladder.endName);
      if (done && done.filmSecond <= row.interval.end) exit = ladder.exitBase;
      else if (internal.instants.some((a) => a.name === "handsOn" && a.filmSecond <= row.interval.end))
        exit = "hanging";
    }
    if (aerial) {
      const flight = parts.find((part) => part.type === "flight" || part.type === "flightFall");
      const land = parts.find((part) => part.type === "flightLand");
      const glide = parts.find((part) => part.type === "glide" && part.props.on.type === "body");
      const reached = (name: string): boolean => internal.instants.some((a) =>
        a.name === name && a.filmSecond <= row.interval.end);
      if (land && reached(land.props.time))
        exit = land.props.feet === "back" || land.props.feet === "chest" ? "lying" : "standing";
      else if (glide?.type === "glide" && glide.props.on.type === "body" && reached(glide.props.on.start))
        exit = "lying";
      else if (flight && reached(flight.props.end) && parts.some((part) => part.type === "immersed")) exit = "immersed";
      else if (flight && reached(flight.props.start)) exit = "airborne";
    }
    // A pose contribution reports uses of its own. It cannot supply inputs to
    // a different law (for example a contact tolerance or a placement setback).
    const defaults: Reader.IAction["defaults"][number][] = [...human.stanceDefaults ?? []];
    // A digit track layered over a rigid trace must preserve the working
    // point on the displayed tool, including between the finger keys.
    const coordinated = parts.some((part) => {
      if (part.type !== "handSequence" || part.props.prop === undefined) return false;
      const prop = part.props.prop;
      return parts.some((other) => other.type === "traceAlong" &&
        other.props.effector.type === "held" && other.props.effector.prop === prop);
    });
    if (parts.some((part) => part.type === "handFasten" || part.type === "handSeparatingZip")) {
      defaults.push({
        key: "contact.point", value: 0.001, unit: "m", overridden: false,
        source: { type: "derived", formula: "One millimetre endpoint limit from prepareLimbFit", from: [] },
      });
      defaults.push({
        key: "contact.turn", value: Rom.ROM_TOLERANCE, unit: "degrees", overridden: false,
        source: { type: "derived", formula: "Angular resolution of the clinical joint solver", from: [] },
      });
    }
    if (coordinated) defaults.push({
      key: "contact.touch", value: 1e-6, unit: "m", overridden: false,
      source: { type: "derived", formula: "One micrometre touch resolution from aae68a6b2c HUMAN_ARM_TRAJECTORY_TOUCH", from: [] },
    });
    for (const [index, part] of parts.entries()) if (part.type === "add") {
      for (const [ordinal, use] of (part.defaults ?? []).entries()) {
        const { source } = use;
        if (source.type === "provisional" || !(source.type === "cited" ? source.citation : source.formula).trim())
          return motionFailure("motion.action", "service", use.key, "a sourced pose contribution",
            "The bound default lacks evidence.", ["parts", index, "defaults", ordinal]);
        defaults.push(use);
      }
    }
    rows[index] = { ...row, entryBase: base, exitBase: exit, defaults, variations };
    humans.push({ family: human.family, eventSides: human.eventSides, opening: human.opening, mood: human.mood,
      tumble: human.tumble, force: human.force, intercept, barEntry: human.barEntry, standingEntry: human.standingEntry,
      row: { ...internal, exitBase: exit, defaults, variations }, cues: human.cues, score: human.score, parts, travel, travelOffset, step, aerial, swing: human.swing, ladder,
      ...(carry !== null && index === rows.length - 1 && { carry }) });
    base = exit;
  }
  for (const clock of pendingBodies) if (clock.start <= closing)
    entities.push({ performer, action: action.id, clock, stop: Math.min(closing, clock.end) });
  for (const item of pending) if (item.start <= closing)
    tracks.push({ ...item, stop: Math.min(closing, item.end) });
  return { success: true, value: rows };
}
