import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCompose,
  IAutoMovieMotionHumanInput,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IPhaseRequest } from "../performance/IPhaseRequest";
import type { registerPhaseClock } from "../performance/registerPhaseClock";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import type { IAgreementRole } from "./IAgreementRole";
import { agreePhases } from "./agreePhases";
import { awaitedRole } from "./awaitedRole";
import { resolveRoles } from "./resolveRoles";

export function prepareAgreement(
  context: Context,
  clock: ReturnType<typeof registerPhaseClock>,
  calls: readonly IPerformanceCall[],
  startOf: (call: IPerformanceCall) => number | null,
) {
  type Result = IAutoMovieResult<IPhasePlan, Registry.IRelative<string>, null>;
  interface IEntry {
    readonly command: Context.IData<IAutoMovieMotionCompose>;
    readonly result: Result;

    /** Where the clock opened; absent while the group has no start. */
    readonly start?: number;
  }
  /** The clocks of each call in order: one, or one for each pass of a loop. */
  const results: Map<IPerformanceCall, IEntry[]> = new Map();
  const active: Set<IPerformanceCall> = new Set();

  function retain(call: IPerformanceCall, entry: IEntry): void {
    const entries: IEntry[] | undefined = results.get(call);
    if (entries) entries.push(entry);
    else results.set(call, [entry]);
  }
  const index: Map<string, Map<string, IPerformanceCall | null>> = new Map();

  function ensureIndex(): void {
    if (!index.size)
      for (const item of calls) {
        let actions: Map<string, IPerformanceCall | null> | undefined = index.get(
          item.performer,
        );
        if (!actions) {
          actions = new Map();
          index.set(item.performer, actions);
        }
        actions.set(item.action.id, actions.has(item.action.id) ? null : item);
      }
  }

  function lookup(performer: string, id: string): IPerformanceCall | null {
    ensureIndex();
    return index.get(performer)?.get(id) ?? null;
  }

  function hasPerformer(performer: string): boolean {
    ensureIndex();
    return index.has(performer);
  }

  return (
    call: IPerformanceCall,
    command: Context.IData<IAutoMovieMotionCompose>,
    input: Context.IData<IAutoMovieMotionHumanInput>,
    request: Omit<IPhaseRequest, "sequence">,
  ): Result => {
    if (active.has(call)) return motionFailure("motion.phase", "cycle", call.action.id,
      "a timing dependency outside the pending agreement", "A role depends on its own unresolved clock.");
    const entries: readonly IEntry[] = results.get(call) ?? [];
    const cached: IEntry | undefined = entries.find((entry) => !entry.result.success ||
      (entry.command === command && entry.start === request.start));
    if (cached) return cached.result;
    // The roles end together, so they open the next pass of a loop together.
    const before: IEntry | undefined = entries.at(-1);
    const again: boolean = !!before?.result.success && !!input.binding?.loop && before.command === command &&
      before.start! + before.result.value.seconds === request.start;
    if (before && !again)
      return motionFailure("motion.phase", "timing", call.action.id, "the agreed occurrence start",
        "The composition opened at a different offset.");
    const group: ReturnType<typeof resolveRoles> = resolveRoles(
      context,
      lookup,
      call,
      command,
      input,
      hasPerformer,
    );
    if (!group.success) {
      retain(call, { command, result: group });
      return group;
    }
    const roles: IAgreementRole[] = group.value;
    const passes: string = context.digest(input.binding?.loop?.count ?? null);
    const other: IAgreementRole | undefined = roles.find((role) => !role.input.binding?.loop !== !input.binding?.loop ||
      context.digest(role.input.binding?.loop?.count ?? null) !== passes);
    if (other) {
      const failure: ReturnType<typeof motionFailure> = motionFailure(
        "motion.phase",
        "conflict",
        other.call.action.id,
        "the same loop for every role",
        "The roles share one clock and repeat it a different number of times.",
        ["roles", other.name],
      );
      for (const member of roles)
        retain(member.call, { command: member.command, result: failure });
      return failure;
    }
    const starts: Map<IPerformanceCall, number> = new Map();
    for (const role of roles) active.add(role.call);
    try {
      for (const role of roles) {
        const start: number | null = again ? request.start : startOf(role.call);
        if (start === null || !(start >= 0 && start < Infinity) ||
            (role.call === call && start !== request.start)) {
          const awaited: IAgreementRole | undefined = start === null
            ? awaitedRole(role, roles)
            : undefined;
          const failure: ReturnType<typeof motionFailure> = awaited
            ? motionFailure("motion.phase", "cycle", role.call.action.id, "a start that does not wait for the shared clock",
              `The role "${role.name}" starts on an instant of "${awaited.name}", but the clock that both share opens only when both have started.`,
              ["roles", role.name])
            : motionFailure("motion.phase", "reference", role.call.action.id,
              "a resolved occurrence start", "The role has no matching entry time.", ["roles", role.name]);
          for (const member of roles)
            retain(member.call, { command: member.command, result: failure });
          return failure;
        }
        starts.set(role.call, start);
      }
      const agreement: ReturnType<typeof agreePhases> = agreePhases(
        context,
        clock,
        roles,
        starts,
        call,
        request,
      );
      for (const [i, role] of roles.entries())
        retain(role.call, { command: role.command, start: starts.get(role.call)!,
          result: agreement.success ? { success: true, value: agreement.value[i]! } : agreement });
      return results.get(call)!.at(-1)!.result;
    } finally {
      for (const role of roles) active.delete(role.call);
    }
  };
}
