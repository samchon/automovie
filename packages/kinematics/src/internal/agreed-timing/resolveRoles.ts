import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCompose,
  IAutoMovieMotionHumanInput,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IAgreementRole } from "./IAgreementRole";

export function resolveRoles(
  context: Context,
  lookup: (performer: string, id: string) => IPerformanceCall | null,
  call: IPerformanceCall,
  command: Context.IData<IAutoMovieMotionCompose>,
  input: Context.IData<IAutoMovieMotionHumanInput>,
  hasPerformer?: (performer: string) => boolean,
): IAutoMovieResult<IAgreementRole[], Registry.IRelative<string>, null> {
  const { timing } = command.law;
  if (timing.type !== "agreed" || !Object.hasOwn(timing.roles, timing.role))
    return motionFailure("motion.phase", "reference", call.action.id, "a declared role",
      "The action has no role in this agreement.", ["role"]);
  const cast: Map<string, IPerformanceCall> = new Map([[timing.role, call]]);
  const performers: Set<string> = new Set([call.performer]);
  for (const [i, partner] of (input.binding?.partners ?? []).entries()) {
    const peer: IPerformanceCall | null = lookup(
      partner.performer,
      partner.action,
    );
    if (!peer) {
      if (hasPerformer && !hasPerformer(partner.performer))
        return motionFailure("motion.phase", "reference", partner.performer, "a staged performer",
          "The partner is missing from the cast.", ["partners", i, "partner"]);
      return motionFailure(
        "motion.phase",
        "reference",
        partner.action,
        "one matching partner action",
        "The partner action is missing or ambiguous.",
        ["partners", i, "of"],
      );
    }
    if (!Object.hasOwn(timing.roles, partner.role) || cast.has(partner.role) ||
        performers.has(partner.performer))
      return motionFailure("motion.phase", "reference", partner.action, "one distinct performer per role",
        "The partner is missing, ambiguous or already assigned.", ["partners", i]);
    performers.add(partner.performer);
    cast.set(partner.role, peer);
  }
  const roles: IAgreementRole[] = [];
  const table: string = context.digest(timing.roles);
  for (const [name, law] of Object.entries(timing.roles)) {
    const member: IPerformanceCall | undefined = cast.get(name);
    if (!member || lookup(member.performer, member.action.id) !== member ||
        member.program.id !== law.action || (member.action.role !== undefined &&
          member.action.role !== name))
      return motionFailure("motion.phase", "reference", name, "a unique occurrence of " + law.action,
        "The role has no matching action.", ["roles", name, "action"]);

    // A call identifies only its entry. An earlier composition or a nested
    // selection needs an occurrence offset that a partner id does not carry.
    let selected: Context.IData<IAutoMovieMotionCompose> | undefined;
    for (const item of member.program.commands) {
      if (
        !selected &&
        (item.type === "call" ||
        item.type === "repeat" ||
        item.type === "choice")
      )
        return motionFailure("motion.phase", "service", member.action.id, "a resolved composition entry",
          "A nested program can move the composition off the action entry.", ["roles", name]);
      if (item.type !== "compose" || !member.program.outputs.includes(item.id))
        continue;
      if (selected && item.law.timing.type !== "agreed") continue;
      if (selected) return motionFailure("motion.phase", "reference", member.action.id,
        "one agreed composition at action entry", "The role has an ambiguous occurrence or offset.",
        ["roles", name]);
      selected = item;
    }
    const rule: typeof command.law.timing | undefined = selected?.law.timing;
    if (!selected || rule?.type !== "agreed" || rule.role !== name || rule.act !== timing.act ||
        (member === call ? selected !== command : context.digest(rule.roles) !== table))
      return motionFailure("motion.phase", "reference", name, "the same act and role table",
        "The selected composition does not declare this agreement.", ["roles", name]);

    const bound: typeof member.action.bindings[number] | undefined =
      member === call
        ? input
        : member.action.bindings.find((row) => row.name === selected.input);
    if (
      bound?.type !== "human" ||
      bound.performer !== member.performer ||
      bound.name !== selected.input
    )
      return motionFailure("motion.phase", "reference", name, "the selected performer's input",
        "The role cannot bind its own timing inputs.", ["roles", name]);
    if (member !== call) {
      const seen: Set<string> = new Set([name]);
      for (const other of bound.binding?.partners ?? []) {
        const target: IPerformanceCall | undefined = cast.get(other.role);
        if (
          !target ||
          seen.has(other.role) ||
          target.performer !== other.performer ||
          target.action.id !== other.action
        )
          return motionFailure("motion.phase", "reference", other.action, "reciprocal partner references",
            "The role identifies a different group of actions.", ["roles", name]);
        seen.add(other.role);
      }
      if (seen.size !== cast.size) return motionFailure("motion.phase", "reference", name,
        "all other roles", "The partner list omits an occurrence.", ["roles", name]);
    }
    roles.push({ name, call: member, command: selected, input: bound, law });
  }
  return { success: true, value: roles };
}
