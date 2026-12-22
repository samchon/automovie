import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionHumanInterruptRow as Rule,
  IAutoMovieMotionHumanPreparedCuts as Cuts,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { ICutDecay } from "./ICutDecay";
import type { IInterruptionRows } from "./IInterruptionRows";
import { entryPolicy } from "./entryPolicy";

/**
 * Admit the cut of an action into the next one by the rules of both.
 *
 * @returns How the motion of the interrupted action goes over into the next one, null
 *   where the next one begins from the pose alone.
 */
export function admitInterruption(
  context: Context,
  call: IPerformanceCall,
  rows: IInterruptionRows,
  successor: IPerformanceCall | undefined,
): IAutoMovieResult<ICutDecay | null, Registry.IRelative<string>, null> {
  type Result = IAutoMovieResult<ICutDecay | null, Registry.IRelative<string>, null>;
  const key: typeof call.action.interruptedBy = call.action.interruptedBy;
  if (!key) return { success: true, value: null };
  const { source, policy, cut } = rows;
  function refuse(kind: string, value: string | number, expected: string, reason: string): Result {
    const finding: Registry.IRelative<string> = motionFinding("motion.interruption", kind,
      ["interruptedBy"], value, expected, reason, "Provide " + expected + ".");
    return { success: false, value: null, errors: [{
      ...finding, via: source.occurrence.iterations.map((iteration) => ({ segments: [], iteration })),
    }] };
  }
  if (!successor || call.action.overlay !== undefined || successor.action.overlay !== undefined ||
      key.performer !== call.performer || successor.performer !== call.performer ||
      key.action !== successor.action.id || successor.action.id === call.action.id)
    return refuse("reference", key.action, "the next base action of this performer",
      "The interruption does not identify the consecutive base actions.");

  const target: ReturnType<typeof entryPolicy> = context.service("motion.interruption", entryPolicy, successor);
  if (!target) return refuse("service", key.action, "a resolved human composition at entry",
    "The successor's opening policy cannot be determined before placement.");
  function select(table: Cuts, name: string, family?: string): readonly Rule[] | undefined {
    if (Object.hasOwn(table, name)) return table[name];
    if (family !== undefined && Object.hasOwn(table, family)) return table[family];
    return Object.hasOwn(table, "any") ? table.any : undefined;
  }
  const outgoing: readonly Rule[] | undefined = select(policy.interrupts, successor.program.id, target.family);
  const incoming: readonly Rule[] | undefined = target.accepts && select(target.accepts, call.program.id, policy.family);
  if (target.accepts && !incoming)
    return refuse("constraint", call.program.id, "a source admitted by the successor",
      "The successor's accepts table excludes this action.");
  if (!outgoing && !incoming)
    return refuse("constraint", successor.program.id, "a declared interruption rule",
      "Neither action authorizes this transition.");

  const { start, end } = source.interval;
  function instant(point: string | number): number | undefined {
    if (typeof point === "string") return source.instants.find((a) => a.name === point)?.filmSecond;
    if (!(point >= 0 && point <= 1)) return undefined;
    return point === 1 ? end : start + (end - start) * point;
  }
  function eligible(rules: readonly Rule[], side: string): readonly Rule[] | Result {
    const matches: Rule[] = [];
    const windows: string[] = [];
    for (const rule of rules) {
      const low: number | undefined = instant(rule.window.start);
      const high: number | undefined = instant(rule.window.end);
      if (low === undefined || high === undefined)
        return refuse("reference", low === undefined ? rule.window.start : rule.window.end,
          "a source instant or share in [0, 1]", "The " + side + " window has an unresolved endpoint.");
      if (low > high) return refuse("timing", low, "an ordered source window",
        "The " + side + " window closes before it opens.");
      // O3DE EMotionFX 91a8255, AnimGraphPlayTimeCondition.cpp:85-109 and
      // AnimGraphTransitionConditionTests.cpp:711-724. Compare the original
      // play time directly. Both bounds here are inclusive on the film clock.
      if (low <= cut && cut <= high) matches.push(rule);
      else windows.push(`[${low}, ${high}]`);
    }
    if (!matches.length) return refuse("timing", cut,
      windows.length ? "a cut in " + windows.join(" or ") + " film seconds" : "a nonempty cut window",
      "The selected " + side + " rule does not allow this cut.");
    return matches;
  }
  const exits = outgoing && eligible(outgoing, "interrupts");
  if (exits && "success" in exits) return exits;
  const entries = incoming && eligible(incoming, "accepts");
  if (entries && "success" in entries) return entries;
  function entry(rule: Rule): string | number {
    return rule.entry === "start" ? 0 : rule.entry;
  }
  for (const exit of exits ?? entries ?? []) {
    const met = exits && entries ? entries.find((option) => option.kind === exit.kind &&
      entry(option) === entry(exit) && option.marker === exit.marker &&
      (option.blend === undefined || exit.blend === undefined || option.blend === exit.blend)) : exit;
    if (!met) continue;
    if (entry(exit) !== 0 || exit.marker !== undefined)
      return refuse("service", exit.entry, "a transition at the successor's opening",
        "An internal entry requires the successor's resolved phase clock.");
    const keep: ICutDecay["keep"] = [...new Set([...exit.keep ?? [], ...met.keep ?? []])];
    const blend: number | undefined = exit.kind === "redirect" ? undefined : exit.blend ?? met.blend;
    if (blend !== undefined && blend < 0)
      return refuse("range", blend, "a decay of zero or more seconds", "The transition decays over a negative time.");
    // At the end of the source nothing of its movement is left to go over.
    if (cut === end && blend === undefined) return { success: true, value: null };
    // A redirected movement keeps the time of its own units.
    if (exit.kind === "redirect") return { success: true, value: { seconds: null, keep } };
    if (blend === undefined)
      return refuse("parameter", key.action, "a blend in the rule of either action",
        `The movement is cut at ${cut} s before its end at ${end} s, and neither rule states in how many seconds it dies away.`);
    return { success: true, value: blend ? { seconds: blend, keep } : null };
  }
  return refuse("constraint", cut, "compatible transition and entry rules",
    "The source and successor disagree at this cut.");
}
