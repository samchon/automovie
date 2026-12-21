import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionCompose,
  IAutoMovieMotionHumanInput,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IPhaseRequest } from "../performance/IPhaseRequest";
import type { registerPhaseClock } from "../performance/registerPhaseClock";
import type { IPhasePlan } from "../phase-clock/IPhasePlan";
import { agreePhases } from "./agreePhases";
import type { IAgreementRole } from "./IAgreementRole";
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
  }
  const results: Map<IPerformanceCall, IEntry> = new Map();
  const active: Set<IPerformanceCall> = new Set();
  const starts: Map<IPerformanceCall, number> = new Map();
  const index: Map<string, Map<string, IPerformanceCall | null>> = new Map();

  function ensureIndex(): void {
    if (!index.size)
      for (const item of calls) {
        let actions: Map<string, IPerformanceCall | null> | undefined = index.get(item.performer);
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
    const cached: IEntry | undefined = results.get(call);
    if (cached) {
      if (!cached.result.success ||
          (cached.command === command && starts.get(call) === request.start)) return cached.result;
      return motionFailure("motion.phase", "timing", call.action.id, "the agreed occurrence start",
        "The composition opened at a different offset.");
    }
    const group: ReturnType<typeof resolveRoles> = resolveRoles(context, lookup, call, command, input, hasPerformer);
    if (!group.success) {
      results.set(call, { command, result: group });
      return group;
    }
    const roles: IAgreementRole[] = group.value;
    for (const role of roles) active.add(role.call);
    try {
      for (const role of roles) {
        const start: number | null = startOf(role.call);
        if (start === null || !(start >= 0 && start < Infinity) ||
            (role.call === call && start !== request.start)) {
          const failure: ReturnType<typeof motionFailure> = motionFailure("motion.phase", "reference", role.call.action.id,
            "a resolved occurrence start", "The role has no matching entry time.", ["roles", role.name]);
          for (const member of roles) results.set(member.call, { command: member.command, result: failure });
          return failure;
        }
        starts.set(role.call, start);
      }
      const agreement: ReturnType<typeof agreePhases> = agreePhases(context, clock, roles, starts, call, request);
      for (const [i, role] of roles.entries())
        results.set(role.call, { command: role.command,
          result: agreement.success ? { success: true, value: agreement.value[i]! } : agreement });
      return results.get(call)!.result;
    } finally {
      for (const role of roles) active.delete(role.call);
    }
  };
}
