import type {
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerMotion as Motion,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { admitProgram } from "../program/admitProgram";
import { programNode } from "../program/programNode";
import type { IPerformanceCall } from "./IPerformanceCall";
import { MotionEnvelope } from "./MotionEnvelope";
import { prepareEntityTracks } from "./prepareEntityTracks";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { prepareRootTracks } from "./prepareRootTracks";
import type { registerPhaseClock } from "./registerPhaseClock";
import { schedulePerformance } from "./schedulePerformance";

export function branchPerformance(
  request: IAutoMovieCompilerRequest,
  clock: ReturnType<typeof registerPhaseClock>,
  source: Reader,
  edit: Motion.IBranchEdit,
): ReturnType<Motion["author"]["branch"]> {
  const { after, savedSecond, suffix } = edit;
  function refuse(
    field: keyof Motion.IBranchEdit,
    reason: string,
  ): ReturnType<Motion["author"]["branch"]> {
    return {
      ...motionFailure("motion.branch", "reference", null, "a complete retained cut", reason, [field]),
      value: source,
    };
  }
  const head = source.actions.filter(
    (row) => row.performer === after.performer && row.action === after.action,
  );
  const join = head.reduce(
    (end, row) => Math.max(end, row.interval.end),
    -Infinity,
  );
  if (!head.length || join <= source.interval.start || join >= source.interval.end ||
      !source.actions.some((row) => row.performer === after.performer && row.interval.start >= join &&
        row.action !== after.action)) return refuse("after", "The action needs both a retained head and a tail.");
  if (!(savedSecond >= source.interval.start && savedSecond < join))
    return refuse("savedSecond", "The retained instant must precede the join.");
  const affected = new Set(suffix.map((item) => item.performer));
  if (
    !affected.size ||
    affected.size !== suffix.length ||
    suffix.some((item) => !item.actions.length)
  )
    return refuse("suffix", "Supply one nonempty replacement for each affected performer.");
  const involves = (id: string | null): boolean => id !== null &&
    affected.has(id);
  if (source.interactions.some((row) => row.filmSecond >= join &&
      (involves(row.actor) || involves(row.target) || involves(row.object))) ||
      source.contacts.some((row) => row.end > join && involves(row.counterpart)) ||
      source.simulations.some(({ window }) => window.end > join && window.kind !== "kinematic" &&
        Object.entries(window.subjects).some(([id, policy]) => affected.has(id) ||
          (policy.releaseOnContact && affected.has(policy.releaseOnContact.otherBody)))) ||
      source.custody.some((row) => row.interval.end > join && affected.has(row.carrier)))
    return refuse("after", "A dependent track must be prepared again with the replacement.");
  if (
    source.actions.some((row) => affected.has(row.performer) && row.interval.start < join && row.interval.end > join)
  )
    return refuse("after", "The cut splits an active action.");
  const entry = source.read({ filmSecond: join, side: "left" });
  if (!entry.success) return { ...entry, value: source };
  const selection = MotionEnvelope.of(source)?.selection;
  const names = entry.value.performers.map((item) => item.id);
  if (suffix.some((row) => !names.includes(row.performer)))
    return refuse("suffix", "A performer is absent.");
  const prefix = source.actions.filter(
    (row) => !affected.has(row.performer) || row.interval.end <= join,
  );
  const timed = request.run({}, (context) => {
    const calls: IPerformanceCall[] = [];
    for (const [index, row] of suffix.entries()) {
      const ids = new Set(prefix.filter((a) => a.performer === row.performer).map((
        a,
      ) => a.action));
      for (const [ordinal, action] of row.actions.entries()) {
        if (ids.has(action.id)) return motionFailure("motion.branch", "duplicate", action.id,
          "an unused action id", "An action shadows the retained prefix.", ["suffix", index, "actions", ordinal]);
        ids.add(action.id);
        const scope = [...(selection?.scope ?? []),
          ...(selection ? [{ type: "performance", id: selection.id }] : []),
          { type: "performer", id: row.performer }, { type: "action", id: action.id }];
        const ref = action.program;
        const node = ref.type === "program" ? ref : programNode(context, ref.id, ref.scope ?? scope, !ref.scope);
        if (!node) return motionFailure("motion.branch", "reference", ref.id, "a visible program",
          "The replacement program is missing.", ["suffix", index, "actions", ordinal, "program"]);
        const admitted = admitProgram(context, node, ref.type === "program" ? scope : (ref.scope ?? []));
        if (!admitted.success) return admitted;
        calls.push({ index, ordinal, performer: row.performer, program: admitted.value,
          action: ordinal === 0 && action.at === undefined ? { ...action, at: join } : action });
      }
    }
    return schedulePerformance(context, clock, names, calls, source.cues);
  });
  if (!timed.success) return { ...timed, value: source };
  const timing = timed.value;
  if (timing.actions.some((row) => row.interval.start < join) ||
      suffix.some(({ performer }) => !timing.actions.some((row) => row.performer === performer &&
        row.interval.start === join))) return refuse("suffix", "The replacement must start at the join.");
  const actions = names.flatMap((id) => [
    ...prefix.filter((row) => row.performer === id),
    ...timing.actions.filter((row) => row.performer === id),
  ]);
  const interval = {
    start: source.interval.start,
    end: actions.reduce((t, row) => Math.max(t, row.interval.end), join),
  };
  const independentEnd = source.simulations.reduce(
    (end, row) => Math.max(end, row.window.end),
    join,
  );
  interval.end = Math.max(interval.end, independentEnd);
  const plans = new Map<string, ReturnType<typeof prepareRootTracks>>();
  for (const subject of entry.value.performers) {
    if (!affected.has(subject.id)) continue;
    const tracks = prepareEntityTracks(request, subject, timing);
    if (!tracks.success) return { ...tracks, value: source };
    plans.set(
      subject.id,
      prepareRootTracks(
        subject,
        entry.value.shapes,
        timing.tracks,
        interval,
        tracks.value,
      ),
    );
  }
  const events = [...source.events.filter((e) => !affected.has(e.performer) || e.filmSecond < join), ...timing.events]
    .sort((a, b) => a.filmSecond - b.filmSecond);
  const branch = preparePerformanceReader({ ...source, actions, events,
    custody: source.custody.filter((row) => !affected.has(row.carrier) || row.interval.end <= join),
    contacts: source.contacts.filter((row) => !affected.has(row.performer) || row.end <= join),
    footfalls: source.footfalls.filter((row) => !affected.has(row.performer) || row.filmSecond < join),
    simulations: source.simulations,
    interactions: [...source.interactions, ...timing.interactions].sort((
      a,
      b,
    ) => a.filmSecond - b.filmSecond),
  }, interval, (instant) => {
    if (
      instant.filmSecond < join || (instant.filmSecond === join && instant.side === "left")
    )
      return source.read(instant);
    const held = instant.filmSecond >= source.interval.end ? { filmSecond: source.interval.end } : instant;
    const prior = source.read(held);
    if (!prior.success) return prior;
    const rows = prior.value.performers.map((subject) => plans.get(subject.id)?.sample(instant) ??
      { subject, shapes: prior.value.shapes.filter((shape) => shape.entryId === subject.id) });
    return { success: true, value: { ...prior.value, filmSecond: instant.filmSecond,
      performers: structuredClone(rows.map((row) => row.subject)),
      shapes: structuredClone([...rows.flatMap((row) => row.shapes),
        ...prior.value.shapes.filter((shape) => !names.includes(shape.entryId))]),
    } };
  }, source, undefined, join);
  return { success: true, value: { source, branch, branchStart: join } };
}
