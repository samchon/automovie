import type {
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { IHumanMotionFinding } from "../../human-refusal-diagnostics/IHumanMotionFinding";

/** Check references in declaration order without evaluating an action or binding any handles. */
export function findHumanCompositionIssues<Phase extends string, Alias extends string>(
  program: IAutoMovieMotionHumanComposition<Phase, Alias>,
): IHumanMotionFinding[] {
  const issues: IHumanMotionFinding[] = [];
  const names: Set<string> = new Set(["start", "end"]);
  if (program.timing.type === "sequence")
    checkSequence(program.timing.props, "timing.props", names);
  else if (program.timing.type !== "agreed") {
    // An occurrence's own clock has no instant to check before it is bound.
    if (program.timing.type !== "input")
      checkIndex(program.timing.index, "timing.index");
  } else {
    const { role, roles }: typeof program.timing = program.timing;
    const own: (typeof roles)[string] | undefined = Object.hasOwn(roles, role)
      ? roles[role]
      : undefined;
    if (own === undefined)
      issues.push({
        kind: "parameter",
        axis: "timing.role",
        value: role,
        feasible: { kind: "alternatives", values: Object.keys(roles) },
        reason: "the act declares no role with this name",
        fix: "perform one of the act's roles or declare this one",
      });
    const order: readonly string[] | undefined = own?.props.phases.map(
      (phase: { name: string }): string => phase.name,
    );
    for (const [name, other] of Object.entries(roles)) {
      const path: string = `timing.roles.${name}`;
      checkSequence(
        other.props,
        `${path}.props`,
        // Only the performed role names its phases on the act's clock; two
        // roles may share one declaration, so the key tells them apart.
        name === role ? names : new Set(["start", "end"]),
      );
      const listed: readonly string[] = other.props.phases.map(
        (phase: { name: string }): string => phase.name,
      );
      if (
        order !== undefined &&
        (listed.length !== order.length ||
          listed.some(
            (phase: string, i: number): boolean => phase !== order[i],
          ))
      )
        issues.push({
          kind: "parameter",
          axis: `${path}.props.phases`,
          value: listed,
          feasible: { kind: "alternatives", values: [...order] },
          reason: "every role of an act passes the same phases in one order",
          fix: "list the act's phases in its order, with length 0 where this role only waits",
        });
      for (const phase of Object.keys(other.blocked ?? {}))
        if (!listed.includes(phase))
          issues.push({
            kind: "parameter",
            axis: `${path}.blocked.${phase}`,
            value: phase,
            feasible: { kind: "alternatives", values: [...listed] },
            reason: "the role has no phase with this name",
            fix: "state the gap for one of the role's phases",
          });
    }
  }
  const operands: readonly (typeof program.parts)[number][] = [
    program.base,
    ...program.parts,
  ];
  if (program.bindBaseDefaults && (program.base.type !== "input" || program.base.operation !== "stand" ||
      program.onBaseFailure === undefined))
    issues.push({
      kind: "parameter", axis: "bindBaseDefaults", value: true,
      reason: "late default uses require an admitted standing base",
      fix: "declare a stand input and its base refusal projection",
    });
  const prefix: number | undefined = program.independentPrefix;
  const sized: boolean = prefix !== undefined &&
    Number.isSafeInteger(prefix) &&
    prefix > 0 &&
    prefix <= program.parts.length;
  if (prefix !== undefined && (!sized || program.timing.type !== "prepared" || program.stages?.length ||
      program.each?.at === "beforeBase"))
    issues.push({
      kind: "parameter", axis: "independentPrefix", value: prefix,
      reason: "a prefix needs a positive count of existing parts directly after a prepared base",
      fix: "bind a prepared clock, omit stages and early rows, and count the opening parts",
    });
  for (const [ordinal, part] of operands.entries()) {
    const index: number = ordinal === 0
      ? 0
      : ordinal + (program.stages?.length ?? 0);
    const path: string = ordinal === 0 ? "base" : `parts[${ordinal - 1}]`;
    if (sized && ordinal !== 0 && (ordinal <= prefix!
      ? part.type === "slot" || part.type === "inputs" || (part.type === "prepared" && part.requires?.length) || (part.type === "input" &&
        (part.at || part.requires?.length || part.over?.length || part.stopOnRefusal || part.skipEmpty))
      : part.type === "input" && part.at === "beforeBase"))
      issues.push({
        kind: "parameter", axis: path, value: part.type,
        reason: "the opening parts must run independently before the suffix",
        fix: "move dependent inputs after the prefix and omit early evaluation",
      });
    if (
      program.timing.type === "summary" &&
      part.type !== "prepared" &&
      part.type !== "slot"
    )
      issues.push({
        kind: "parameter", axis: `${path}.type`, value: part.type,
        reason: "a reduced clock has no named phase solver",
        fix: "use a prepared part or a slot, or supply a complete clock",
      });
    if (part.type === "inputs") {
      checkIndex(part.index, `${path}.index`);
      if (part.over !== undefined)
        for (const [i, slot] of part.over.entries())
          checkSlot(slot, index, `${path}.over[${i}]`);
    } else if (part.type === "prepared" || part.type === "input") {
      checkIndex(part.index, `${path}.index`);
      if (part.type === "input" && part.at === "beforeBase" && ordinal === 0)
        issues.push({
          kind: "parameter", axis: "base.at", value: part.at,
          reason: "the base cannot precede itself",
          fix: "omit the execution override on the base",
        });
      if (part.type === "input" && part.abortOnRefusal &&
          (ordinal !== 1 || part.operation !== "trunkTurn" || part.at !== undefined || part.stopOnRefusal ||
            program.base.type !== "entered" || program.timing.type !== "prepared" || program.stages?.length ||
            prefix !== undefined || program.each?.at === "beforeBase" ||
            program.parts.some((
              other: (typeof program.parts)[number],
            ): boolean =>
              other.type === "input" && other.at === "beforeBase")))
        issues.push({
          kind: "parameter", axis: `${path}.abortOnRefusal`, value: true,
          reason: "an immediate turn refusal requires the entered posture without prior findings",
          fix: "place the turn first after entry on a prepared clock",
        });
      if (part.type === "input" && part.stopOnRefusal && (ordinal === 0 || (part.at === "beforeBase" &&
          (ordinal !== 1 || program.stages?.length || program.each?.at === "beforeBase" ||
            program.parts.some((
              other: (typeof program.parts)[number],
              i: number,
            ): boolean =>
              i !== 0 && other.type === "input" && other.at === "beforeBase")))))
        issues.push({
          kind: "parameter", axis: `${path}.stopOnRefusal`, value: part.stopOnRefusal,
          reason: "there is no completed base to publish at this point",
          fix: ordinal === 0 ? "use the clock's base failure policy" : "move the stopping part after the base",
        });
      if (part.type === "input" && part.skipEmpty &&
          (part.operation !== "handSequence" ||
            ordinal === 0 ||
            part.at === "beforeBase"))
        issues.push({
          kind: "parameter", axis: `${path}.skipEmpty`, value: part.skipEmpty,
          reason: "only a hand sequence following the base can omit an empty finger track",
          fix: "omit skipEmpty or use it on a hand sequence after the base",
        });
      const available: number = part.type === "input" && part.at === "beforeBase"
        ? 0
        : index;
      if (part.requires !== undefined)
        for (const [i, slot] of part.requires.entries())
          checkSlot(slot, available, `${path}.requires[${i}]`);
      if (part.type === "input" && part.over !== undefined)
        for (const [i, slot] of part.over.entries())
          checkSlot(slot, available, `${path}.over[${i}]`);
    } else if (part.type === "slot") {
      checkSlot(part.slot, index, `${path}.slot`);
      if (operands[part.slot - (program.stages?.length ?? 0)]?.type === "inputs" &&
          part.slot > (program.stages?.length ?? 0))
        issues.push({
          kind: "parameter", axis: `${path}.slot`, value: part.slot,
          reason: "an inputs place holds any number of parts, not one to publish again",
          fix: "name a single part's slot, or layer the place with over",
        });
      if (part.requires !== undefined)
        for (const [i, slot] of part.requires.entries())
          checkSlot(slot, index, `${path}.requires[${i}]`);
    } else if (part.type !== "entered" && part.type !== "enteredStanding" && part.type !== "lie" &&
        (program.timing.type === "sequence" || program.timing.type === "agreed")) {
      if (part.type === "handSequence") {
        for (const [i, key] of part.props.keys.entries())
          checkName(key.time, `${path}.props.keys[${i}].time`);
        if (part.props.start !== undefined)
          checkName(part.props.start, `${path}.props.start`);
        if (part.props.back !== undefined)
          checkName(part.props.back, `${path}.props.back`);
      } else for (const key of ["start", "end"] as const) {
        const name: string = part.props[key];
        if (part.type === "claim" && key === "end" && name === "after")
          continue;
        checkName(name, `${path}.props.${key}`);
      }
    }
    if (ordinal === 0 && program.onBaseFailure !== undefined &&
        (program.timing.type === "supported" ||
          program.timing.type === "summary"))
      issues.push({
        kind: "parameter", axis: "onBaseFailure", value: program.timing.type,
        reason: "this clock already defines what a refused base retains",
        fix: "omit the second projection or bind a complete prepared clock",
      });
    if (ordinal === 0 && program.stages !== undefined)
      for (const [i, stage] of program.stages.entries()) {
        if (program.timing.type === "summary")
          issues.push({
            kind: "parameter", axis: `stages[${i}]`, value: stage.operation,
            reason: "a reduced clock cannot run a timed prerequisite",
            fix: "use a complete clock or bind the previously prepared outcome",
          });
        checkIndex(stage.index, `stages[${i}].index`);
        if (stage.over !== undefined)
          for (const [j, slot] of stage.over.entries())
            checkSlot(slot, i + 1, `stages[${i}].over[${j}]`);
        if (stage.extend !== undefined)
          for (const [j, slot] of stage.extend.entries())
            checkSlot(slot, i + 2, `stages[${i}].extend[${j}]`);
      }
  }
  if (program.each !== undefined) {
    const { index, operations }: typeof program.each = program.each;
    checkIndex(index, "each.index");
    if (program.each.over !== undefined) {
      if (program.each.at === "beforeBase")
        issues.push({
          kind: "parameter", axis: "each.over", value: index,
          reason: "a row cannot depend on layers that have yet to execute",
          fix: "evaluate the group after the fixed parts or omit the layer list",
        });
      else
        for (const [i, slot] of program.each.over.entries())
          checkSlot(slot, 1 + (program.stages?.length ?? 0) + program.parts.length, `each.over[${i}]`);
    }
    if (operations.length === 0)
      issues.push({
        kind: "parameter", axis: "each.operations", value: operations.length,
        reason: "a repeated row must contain an operation",
        fix: "declare at least one operation or omit the row",
      });
    if (program.timing.type === "summary")
      issues.push({
        kind: "parameter", axis: "each", value: index,
        reason: "a reduced clock cannot prepare a row of operations",
        fix: "supply a complete clock for the row",
      });
  }
  if (program.tail !== undefined) checkIndex(program.tail.index, "tail.index");
  return issues;

  /** Collect a sequence's instants while reporting the names it repeats or misses. */
  function checkSequence(
    { phases, names: aliases }: IAutoMovieMotionHumanPhases.ISequence<Phase, Alias>,
    path: string,
    known: Set<string>,
  ): void {
    for (const [i, phase] of phases.entries()) {
      if (known.has(phase.name))
        issues.push({
          kind: "parameter",
          axis: `${path}.phases[${i}].name`,
          value: phase.name,
          reason: "the clock already has an instant with this name",
          fix: "give each phase a distinct name other than start and end",
        });
      known.add(phase.name);
    }
    if (aliases === undefined) return;
    const sources: Set<string> = new Set(known);
    for (const [source, stated] of Object.entries<
      Alias | readonly Alias[] | undefined
    >(aliases)) {
      if (stated === undefined) continue;
      const axis: string = `${path}.names.${source}`;
      if (!sources.has(source))
        issues.push({
          kind: "parameter",
          axis,
          value: source,
          reason: "the alias refers to an undeclared instant",
          fix: "choose a phase, start or end as the alias source",
        });
      for (const alias of Array.isArray(stated) ? stated : [stated]) {
        if (typeof alias !== "string" || known.has(alias))
          issues.push({
            kind: "parameter",
            axis,
            value: alias,
            reason: "each added name must be new to the clock",
            fix: "use a fresh name for this alias",
          });
        // Record even an invalid source's alias so its uses do not repeat the same failure.
        if (typeof alias === "string") known.add(alias);
      }
    }
  }

  function checkSlot(slot: number, index: number, axis: string): void {
    if (!Number.isSafeInteger(slot) || slot < 0 || slot >= index)
      issues.push({
        kind: "parameter",
        axis,
        value: slot,
        reason: "the slot does not name an earlier outcome of this action",
        fix: "use slot zero for the base or a preceding part's slot",
      });
  }

  function checkName(name: string, axis: string): void {
    if (!names.has(name))
      issues.push({
        kind: "parameter",
        axis,
        value: name,
        reason: "the declared sequence has no instant with this name",
        fix: "use a phase name, a declared alias, start or end",
      });
  }

  function checkIndex(index: number, axis: string): void {
    if (!Number.isSafeInteger(index) || index < 0)
      issues.push({
        kind: "parameter",
        axis,
        value: index,
        reason: "a binding reference needs a nonnegative safe integer index",
        fix: "use the zero-based position in the binding",
      });
  }
}
