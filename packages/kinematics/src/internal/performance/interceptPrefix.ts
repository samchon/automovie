import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanInput,
  IAutoMovieResult,
  IAutoMovieMotionPerformance as Performance,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import type { IInterceptRequest } from "../human-intercept/IInterceptRequest";
import { prepareSpeakers } from "../human-speech/prepareSpeakers";
import { motionFailure } from "../motion/motionFailure";
import type { ICallList } from "./ICallList";
import type { IClockFacts } from "./IClockFacts";
import type { IPerformanceCall } from "./IPerformanceCall";
import { visitPhaseSizes } from "./visitPhaseSizes";

/** Keep the thrower's original indices and causal prerequisites. No receiving clock can be its own input. */
export function interceptPrefix(
  list: ICallList,
  requests: readonly IInterceptRequest[],
  releases?: IClockFacts["releases"],
): IAutoMovieResult<ICallList, Registry.IRelative<string>, null> {
  const index = new Map<string, Map<string, number>>();
  const byPerformer = new Map<string, IPerformanceCall[]>();
  for (const call of list.calls) {
    const { performer, action, ordinal } = call;
    const actions = index.get(performer) ?? new Map<string, number>();
    actions.set(action.id, actions.has(action.id) ? -1 : ordinal);
    index.set(performer, actions);
    const rows = byPerformer.get(performer) ?? [];
    rows.push(call);
    byPerformer.set(performer, rows);
  }
  // Each round admits all independent throws (and their unblocked causal
  // prerequisites) through the last known reception.
  const blocked = new Map<string, number>();
  for (const { performer, action, part } of requests) {
    const { against, prop } = part.props;
    if (releases?.some((row) => row.action === against.action &&
      row.event.actor === against.performer && row.event.object === prop)) continue;
    const ordinal = index.get(performer)?.get(action) ?? -1;
    blocked.set(
      performer,
      Math.min(blocked.get(performer) ?? Infinity, ordinal),
    );
  }
  const last = new Map<string, number>();
  const speakers = prepareSpeakers(list.calls);
  const heard = new Set<ICallList.ISpeech>();
  for (const { part } of requests) {
    const { performer, action } = part.props.against;
    const ordinal = index.get(performer)?.get(action);
    if (ordinal === undefined || ordinal < 0)
      return motionFailure("motion.intercept", "reference", action, "a unique throwing action",
        "The referenced action is absent or ambiguous.", ["against"]);
    if (ordinal >= (blocked.get(performer) ?? Infinity)) continue;
    // Transitively close causal dependencies; reject only if a dependency
    // reaches a blocked catch or an action after one.
    const closure = new Map<string, number>([[performer, ordinal]]);
    const scanned = new Map<string, number>();
    const queue: string[] = [performer];
    const lines = new Set<ICallList.ISpeech>();
    let ok = true;
    function depend(depPerformer: string, depAction: string): void {
      if (!ok) return;
      const depOrd = index.get(depPerformer)?.get(depAction);
      if (depOrd === undefined || depOrd < 0) return;
      if (depOrd >= (blocked.get(depPerformer) ?? Infinity)) {
        ok = false;
        return;
      }
      if (depOrd > (closure.get(depPerformer) ?? -1)) {
        closure.set(depPerformer, depOrd);
        queue.push(depPerformer);
      }
    }
    /** Follow a line to the actions that speak it, or to the cue its own track starts on. */
    function hear(
      depPerformer: string,
      line: string,
    ): Context.IData<Performance.IStart> | undefined {
      const own = list.speech?.find(
        ({ track }) => track.performer === depPerformer && track.line === line,
      );
      if (!own) {
        for (const { action: { id } } of speakers(depPerformer, line))
          depend(depPerformer, id);
        return undefined;
      }
      if (lines.has(own)) return undefined;
      lines.add(own);
      return own.track.start;
    }
    while (queue.length && ok) {
      const actor = queue.pop()!;
      const limit = closure.get(actor)!;
      const doneThrough = scanned.get(actor) ?? -1;
      if (limit <= doneThrough) continue;
      scanned.set(actor, limit);
      for (const call of byPerformer.get(actor) ?? []) {
        if (call.ordinal <= doneThrough || call.ordinal > limit) continue;
        callDependencies(call, depend, hear);
        if (!ok) break;
      }
    }
    if (!ok) continue;
    for (const line of lines) heard.add(line);
    for (const [actor, limit] of closure)
      last.set(actor, Math.max(last.get(actor) ?? -1, limit));
  }
  const calls = list.calls.filter(
    (call) => call.ordinal <= (last.get(call.performer) ?? -1),
  );
  if (!calls.length)
    return motionFailure("motion.intercept", "timing", requests[0]?.action, "an independent launch",
      "This release depends on a receiver whose time still requires a release.", ["against"]);
  return {
    success: true,
    value: {
      ...list,
      calls,
      ...(list.speech && { speech: list.speech.filter((item) => heard.has(item)) }),
    },
  };
}

/** Collect direct cross-action timing/reference keys from one call. */
function callDependencies(
  call: IPerformanceCall,
  emit: (performer: string, action: string) => void,
  hear: (
    performer: string,
    line: string,
  ) => Context.IData<Performance.IStart> | undefined,
): void {
  const { action } = call;
  if (action.overlay !== undefined) emit(call.performer, action.overlay);
  function key(ref: Performance.IActionKey): void {
    emit(ref.performer, ref.action);
  }
  function visitStart(at: typeof action.at | typeof action.until): void {
    if (!at || typeof at === "number") return;
    if (at.type === "instant") emit(at.performer, at.anchor);
    else if (at.type === "join") at.after.forEach(key);
    else if (at.type === "speech") visitStart(hear(at.performer, at.line));
  }
  visitStart(action.at);
  for (const pin of action.pins ?? []) visitStart(pin.at);
  visitStart(action.until);
  if (action.interruptedBy) key(action.interruptedBy);
  function binding(
    input: Context.IData<IAutoMovieMotionHumanInput["binding"]>,
  ): void {
    if (!input) return;
    input.partners?.forEach(key);
    if (input.timing)
      visitPhaseSizes(input.timing, input.lengths, { reference: key });
    if (input.against) {
      key(input.against.when.against);
      binding(input.against.match);
      binding(input.against.otherwise);
    }
    if (input.sided) {
      if (input.sided.by.type === "incoming") key(input.sided.by.against);
      binding(input.sided.left);
      binding(input.sided.right);
    }
    if (input.instead) binding(input.instead.play);
  }
  for (const input of action.bindings)
    if (input.type === "human") binding(input.binding);
  for (const command of call.program.commands) if (command.type === "compose") {
    const { timing } = command.law;
    const sequence = timing.type === "sequence"
      ? timing.props
      : timing.type === "agreed"
        ? timing.roles[timing.role]?.props
        : undefined;
    const input = action.bindings.find((item) => item.name === command.input);
    if (sequence)
      visitPhaseSizes(sequence, input?.type === "human" ? input.binding?.lengths : undefined, { reference: key });
  }
}
