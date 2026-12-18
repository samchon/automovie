import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanComposition,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPartInputs,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStage,
} from "@automovie/interface";

import { prepareHumanSupportedAction } from "../../base/prepareHumanSupportedAction";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { extendHumanAuthoringContext } from "../../part-composition/extendHumanAuthoringContext";
import { prepareHumanAuthoringResult } from "../../part-composition/prepareHumanAuthoringResult";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import type { HumanSlot } from "./HumanSlot";
import { admitsHumanSlots } from "./admitsHumanSlots";
import { appendHumanGroup } from "./appendHumanGroup";
import { appendHumanTail } from "./appendHumanTail";
import { compileHumanPart } from "./compileHumanPart";
import { findHumanChainedTakeoff } from "./findHumanChainedTakeoff";
import { findHumanFlightTakeoffs } from "./findHumanFlightTakeoffs";
import { findHumanSlotTakeoff } from "./findHumanSlotTakeoff";
import { prepareHumanInputs } from "./prepareHumanInputs";
import { prepareHumanOccurrence } from "./prepareHumanOccurrence";
import { prepareHumanPolicyPublication } from "./prepareHumanPolicyPublication";
import { projectHumanPart } from "./projectHumanPart";
import { readHumanPreparedPart } from "./readHumanPreparedPart";
import { resolveHumanCompositionTiming } from "./resolveHumanCompositionTiming";

/** Lower the ordered part producers once. Only a reached attempt binds handles or prepares motion. */
export function prepareHumanComposition<Phase extends string, Alias extends string = never>(
  program: IAutoMovieMotionHumanComposition<Phase, Alias>,
  bindSupportedEnds: boolean = false,
): (
  context: IAutoMovieMotionHumanActionContext,
  binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
) => ReturnType<typeof prepareHumanAuthoringResult> {
  type Instant = Phase | Alias | "start" | "end";
  type IOutcome = IAutoMovieMotionHumanAuthoring.IPartOutcome;
  type Reader = ReturnType<typeof compileHumanPart<Instant>>;
  const { timing, policy }: IAutoMovieMotionHumanComposition<Phase, Alias> = program;
  if (bindSupportedEnds && (timing.type !== "supported" ||
      (program.base.type !== "input" && program.base.type !== "prepared")))
    throw new Error("A terminal posture requires a supported input or prepared base.");
  const publication: ReturnType<typeof prepareHumanPolicyPublication> = prepareHumanPolicyPublication(
    policy,
  );
  if (timing.type === "summary") {
    // Admission guarantees this reduced clock never reaches a timed solver.
    // Keep native event and variation readers intact, including a refusal's
    // intentionally empty planned events.
    const parts: typeof program.parts = program.parts;
    return function prepareSummary(
      context: IAutoMovieMotionHumanActionContext,
      binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
    ): ReturnType<typeof prepareHumanAuthoringResult> {
      const phases: IAutoMovieMotionHumanAuthoring.IPrepareResult["phases"] | undefined = binding?.summaries?.[timing.index];
      if (phases === undefined)
        return refuseHumanMotion({
          kind: "parameter", axis: `summaries[${timing.index}]`, value: timing.index,
          reason: "the binding supplies no realized end and events at this index",
          fix: "supply the referenced summary in the binding",
        }, context.offset);
      if (program.base.type !== "prepared")
        throw new Error("An admitted summary lost its base.");
      const under: IOutcome = readHumanPreparedPart(
        context,
        binding,
        program.base.index,
      );
      const outcomes: IOutcome[] = [];
      let slots: (IOutcome | undefined)[] | undefined;
      for (const part of parts) {
        let outcome: IOutcome | undefined;
        if (part.type !== "slot" && part.type !== "prepared")
          throw new Error("A reduced clock cannot run a timed solver.");
        const prior: readonly (IOutcome | undefined)[] = slots ?? outcomes;
        if (
          part.requires === undefined ||
          admitsHumanSlots(part.requires, under, prior)
        ) {
          if (part.type === "prepared")
            outcome = readHumanPreparedPart(context, binding, part.index);
          else {
            const source: IOutcome | undefined = part.slot === 0
              ? under
              : prior[part.slot - 1];
            if (source !== undefined) outcome = projectHumanPart(part, source);
          }
        }
        if (outcome === undefined) slots ??= outcomes.slice();
        else outcomes.push(outcome);
        slots?.push(outcome);
      }
      if (program.tail !== undefined)
        appendHumanTail(outcomes, context, binding, program.tail.index);
      const result: ReturnType<typeof prepareHumanAuthoringResult> = prepareHumanAuthoringResult(
        context,
        {
          ...policy,
          phases,
          base: under,
          parts: outcomes,
        },
        binding,
        publication?.(),
      );
      return finish(result, binding);
    };
  }
  const base: Reader = compileHumanPart<Instant>(program.base);
  const stages: Reader[] | undefined = program.stages?.map(
    (stage: IAutoMovieMotionHumanStage): Reader =>
      compileHumanPart<Instant>({
        type: "input",
        operation: stage.operation,
        index: stage.index,
        ...(stage.over !== undefined && { over: stage.over }),
      }),
  );
  type Part = (typeof program.parts)[number];
  // Only the places of one part have a reader. Their groups wait for a binding.
  const takeoffs: ReadonlyMap<number, number> = findHumanFlightTakeoffs(program);
  const slotTakeoff = (slot: number): number | undefined => findHumanSlotTakeoff(program, slot);
  const chains: readonly IAutoMovieMotionHumanPartInputs[] = program.parts.filter(
    (part: (typeof program.parts)[number]): part is IAutoMovieMotionHumanPartInputs =>
      part.type === "inputs" && part.chained === true,
  );
  const steps: (Reader | undefined)[] = program.parts.map(
    (part: Part): Reader | undefined =>
      part.type === "inputs"
        ? undefined
        : compileHumanPart<Instant>(
            part,
            part.type === "input" ? takeoffs.get(part.index) : undefined,
          ),
  );
  const first: Part | undefined = program.parts[0];
  const abort: boolean = first?.type === "input" &&
    first.abortOnRefusal === true;
  const independent: number = program.independentPrefix ?? 0;
  const before: number[] = [];
  let stops: boolean[] | undefined;
  for (const [i, part] of program.parts.entries()) {
    if (part.type === "input" && part.at === "beforeBase") before.push(i);
    if (part.type === "input" && part.stopOnRefusal) (stops ??= [])[i] = true;
  }
  const { each }: typeof program = program;
  // A supplied clock was admitted before this action and reports nothing here.
  const times: boolean = timing.type !== "prepared" &&
    timing.type !== "supported";
  type Timed = ReturnType<typeof resolveHumanCompositionTiming<Phase, Alias>>;
  type Result = ReturnType<typeof prepareHumanAuthoringResult>;
  const decide: ReturnType<typeof prepareHumanOccurrence<Phase, Alias>> =
    prepareHumanOccurrence<Phase, Alias>(program);
  return function prepare(
    context: IAutoMovieMotionHumanActionContext,
    binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
  ): ReturnType<typeof prepareHumanAuthoringResult> {
    const occurrence: ReturnType<typeof decide> = decide(context, binding);
    if (!occurrence.success) return occurrence;
    ({ context, binding } = occurrence.value);
    // Operands can be live, so the pairing reads them only when a flight is timed.
    const bound: typeof binding = binding;
    const timed: Timed = resolveHumanCompositionTiming(
      context,
      timing,
      binding,
      takeoffs.size === 0 && chains.length === 0
        ? undefined
        : (operation: IAutoMovieMotionHumanOperand) => {
            const operands: readonly IAutoMovieMotionHumanOperand<Instant>[] | undefined =
              bound?.operands;
            const props = (
              under: IAutoMovieMotionHumanOperand<Instant> | undefined,
            ): IAutoMovieMotionHumanFlight.ITakeoff<string> | undefined =>
              under?.type === "flightTakeoff" ? under.props : undefined;
            if (operands !== undefined)
              for (const [flight, takeoff] of takeoffs)
                if (operands[flight] === operation) return props(operands[takeoff]);
            for (const chain of chains) {
              const group: readonly IAutoMovieMotionHumanOperand<Instant>[] | undefined =
                bound?.groups?.[chain.index];
              const at: number = group?.indexOf(operation as IAutoMovieMotionHumanOperand<Instant>) ?? -1;
              if (at === -1) continue;
              const found: findHumanChainedTakeoff.Found | undefined =
                findHumanChainedTakeoff(group!, at, chain.over, slotTakeoff);
              if (found === undefined) return undefined;
              return props(found.type === "group" ? group![found.index] : operands?.[found.index]);
            }
            return undefined;
          },
    );
    if (!timed.success) return timed;
    const phases: IAutoMovieMotionHumanPhases<Instant> = timed.value;
    const parts: IOutcome[] = [];
    let pending: (IOutcome | undefined)[] | undefined;
    if (before.length !== 0) {
      pending = new Array<IOutcome | undefined>(steps.length).fill(undefined);
      for (const i of before)
        pending[i] =
        steps[i]!(context, phases, binding, undefined, parts)!;
    }
    let early: IOutcome[] | undefined;
    if (each?.at === "beforeBase") {
      early = [];
      appendHumanGroup(
        early,
        context,
        phases,
        each,
        binding?.groups?.[each.index],
      );
    }
    // Admission forbids dependencies on earlier slots at the base.
    const under: IOutcome = base(context, phases, binding, undefined, parts)!;
    const projection: typeof program.onBaseFailure = program.onBaseFailure;
    if (projection !== undefined && "success" in under && !under.success) {
      if (under.value === null)
        return withContactWarnings({ ...under, value: null }, timed);
      const prefix: IAutoMovieMotionHumanPreparedPart & { end?: number } = under.value;
      const end: number = prefix.end ?? phases.end;
      const include: boolean = projection.policy !== "omit";
      const result: Result = prepareHumanAuthoringResult(
        context,
        {
          ...(include && policy),
          phases: {
            end,
            ...(projection.uses && { uses: phases.uses }),
            events: (): IAutoMovieMotionEvent[] => {
              if (projection.events === "none") return [];
              const events: IAutoMovieMotionEvent[] = phases.events();
              return projection.events === "all"
                ? events
                : events.filter(
                    (event: IAutoMovieMotionEvent): boolean => event.time <= end,
                  );
            },
          },
          base: under,
          parts,
        },
        include ? binding : undefined,
        include ? publication?.() : undefined,
      );
      return times
        ? withContactWarnings(result, timed)
        : result;
    }
    if (timing.type === "supported") {
      let support: Exclude<IOutcome, IAutoMovieMotionHumanPreparedPart> =
        "success" in under ? under : { success: true, value: under };
      // Retain the destination even if the continuation refuses without a
      // value. An unfinished support keeps its own final posture instead.
      if (bindSupportedEnds && support.success) {
        const ends: IAutoMovieMotionHumanBinding["ends"] = binding?.ends;
        if (ends === undefined)
          return refuseHumanMotion({
            kind: "parameter", axis: "ends", value: undefined,
            reason: "the accepted support requires a terminal posture",
            fix: "supply the admitted posture in the binding",
          }, context.offset);
        support = { ...support, value: { ...support.value, ends } };
      }
      return prepareHumanSupportedAction(
        context,
        phases,
        support,
        (accepted: IAutoMovieMotionHumanPreparedPart): Result =>
          compose(
            context,
            binding,
            timed,
            phases,
            accepted,
            parts,
            early,
            pending,
            occurrence.value.parts,
          ),
      );
    }
    return compose(
      context,
      binding,
      timed,
      phases,
      under,
      parts,
      early,
      pending,
      occurrence.value.parts,
    );
  };

  function compose(
    context: IAutoMovieMotionHumanActionContext,
    binding: IAutoMovieMotionHumanBinding<Phase, Alias> | undefined,
    timed: Timed,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    under: IOutcome,
    parts: IOutcome[],
    early: IOutcome[] | undefined,
    pending: (IOutcome | undefined)[] | undefined,
    decided: readonly IOutcome[],
  ): Result {
    let slots: HumanSlot[] | undefined;
    let current: IAutoMovieMotionHumanActionContext = context;
    type Prior = Pick<ReturnType<typeof prepareHumanAuthoringResult>, "warnings">;
    let earlier: Prior[] | undefined;
    if (stages !== undefined && stages.length !== 0) {
      const family: Pick<typeof policy, "family"> = policy.family === undefined
        ? {}
        : { family: policy.family };
      if ("success" in under && !under.success)
        return withContactWarnings(prepareHumanAuthoringResult(context, {
          ...family, phases, base: under, parts: [],
        }), timed);
      earlier = [timed];
      if ("success" in under) {
        earlier.push(under);
        under = under.value;
      }
      for (const [index, stage] of stages.entries()) {
        const outcome: IOutcome = stage(
          current,
          phases,
          binding,
          under,
          parts,
        )!;
        parts.push(outcome);
        if ("success" in outcome) {
          if (!outcome.success)
            return withContactWarnings(prepareHumanAuthoringResult(context, {
              ...family, phases, base: under, parts,
            }), ...earlier);
        }
        const extend: readonly number[] | undefined = program.stages![index]!.extend;
        if (extend !== undefined)
          current = extendHumanAuthoringContext(current, extend.map((
            slot: number,
          ): IAutoMovieMotionHumanPreparedPart => {
            const layer: IOutcome = slot === 0 ? under : parts[slot - 1]!;
            if (!("success" in layer)) return layer;
            if (!layer.success)
              throw new Error("A refused prerequisite cannot extend the action.");
            return layer.value;
          }));
      }
      // Publication order is independent of prerequisite evaluation order.
      if (program.stageWarnings !== "publication")
        for (const [i, stage] of parts.entries())
          if ("success" in stage && stage.success) {
            earlier.push(stage);
            parts[i] = stage.value;
          }
      slots = parts;
      parts = [];
    }
    if (independent !== 0) {
      for (let i: number = 0; i < independent; ++i)
        parts.push(steps[i]!(current, phases, binding, under, parts)!);
      // Finish both fits before inspecting either result. Preserve the
      // successful support even when the first requested grip refused.
      let failed: IOutcome[] | undefined;
      let retained: number = 0;
      for (const part of parts)
        if ("success" in part && !part.success) (failed ??= []).push(part);
        else parts[retained++] = part;
      if (failed !== undefined) {
        for (const part of failed) parts[retained++] = part;
        return prepareHumanAuthoringResult(context, {
          phases,
          base: under,
          parts,
        });
      }
    }
    // Ordinary refusals collect independent suffix findings. An explicit
    // prerequisite returns just its prefix, with native part warnings once.
    for (let i: number = independent; i < steps.length; ++i) {
      const part: Part = program.parts[i]!;
      if (part.type === "inputs") {
        slots ??= parts.slice();
        const group: readonly IOutcome[] | undefined = prepareHumanInputs(
          current,
          phases,
          part,
          binding?.groups?.[part.index],
          under,
          slots,
          () => binding?.operands,
          slotTakeoff,
        );
        if (group !== undefined) parts.push(...group);
        slots.push(group);
        continue;
      }
      const outcome: IOutcome | undefined =
        pending?.[i] ??
          steps[i]!(current, phases, binding, under, slots ?? parts);
      // Split the stable slot addresses from emitted outcomes only at the
      // first suppressed dependency. Aliases must keep their original index.
      if (outcome === undefined) slots ??= parts.slice();
      else {
        if (
          abort &&
          i === 0 &&
          "success" in outcome &&
          !outcome.success &&
          outcome.value === null
        )
          return { ...outcome, value: null };
        parts.push(outcome);
        if (stops?.[i] && "success" in outcome && !outcome.success) {
          const prefix: Result = prepareHumanAuthoringResult(context, {
            phases,
            base: under,
            parts,
          });
          if (independent !== 0) return admitted(prefix, binding);
          return earlier === undefined
            ? prefix
            : withContactWarnings(prefix, ...earlier);
        }
      }
      if (program.stageWarnings === "publication" && stages !== undefined && slots !== undefined &&
          outcome !== undefined && "success" in outcome && outcome.success) {
        if (
          part.type === "slot" &&
          part.slot > 0 &&
          part.slot <= stages.length
        ) {
          // Stages hold one outcome each.
          const original: IOutcome = slots[part.slot - 1] as IOutcome;
          if ("success" in original && original.success)
            slots[part.slot - 1] = original.value;
          slots.push(outcome.value);
          continue;
        }
      }
      slots?.push(outcome);
    }
    if (early !== undefined) {
      for (const part of early) parts.push(part);
    } else if (each !== undefined) {
      const prior: readonly HumanSlot[] = slots ?? parts;
      if (each.over === undefined || admitsHumanSlots(each.over, under, prior))
        appendHumanGroup(parts, current, phases, each, binding?.groups?.[each.index], under, prior);
    }
    if (program.tail !== undefined)
      appendHumanTail(parts, context, binding, program.tail.index);
    parts.push(...decided);
    if (program.bindBaseDefaults) {
      const uses: IAutoMovieMotionHumanBinding["baseDefaults"] = binding?.baseDefaults;
      if (uses?.length) {
        const stance: IAutoMovieMotionHumanPreparedPart | null = "success" in under
          ? under.value
          : under;
        if (stance !== null) {
          const value: IAutoMovieMotionHumanPreparedPart = {
            ...stance,
            defaults: [...stance.defaults, ...uses],
          };
          under = "success" in under ? { ...under, value } : value;
        }
      }
    }
    const omit: boolean = (timing.type === "prepared" &&
      timing.events === "omit") || timing.type === "supported" &&
      (timing.events === "omit" ||
        (timing.events === "bound" &&
        binding?.omitPhaseEvents === true));
    const result: ReturnType<typeof prepareHumanAuthoringResult> =
      prepareHumanAuthoringResult(
        context,
        {
          ...policy,
          phases: omit
            ? { end: phases.end, uses: phases.uses, events: (): [] => [] }
            : phases,
          base: under,
          parts,
        },
        binding,
        publication?.(),
      );
    const assembled: Result = finish(result, binding);
    if (independent !== 0) return admitted(assembled, binding);
    if (earlier !== undefined)
      return withContactWarnings(assembled, ...earlier);
    return times
      ? withContactWarnings(assembled, timed)
      : assembled;
  }

  function admitted(
    result: Result,
    binding: IAutoMovieMotionHumanBinding<Phase, Alias> | undefined,
  ): Result {
    const warnings: IAutoMovieMotionHumanBinding["admittedWarnings"] = binding?.admittedWarnings;
    return warnings === undefined || warnings.length === 0
      ? result
      : withContactWarnings(result, { warnings });
  }

  function finish(
    result: ReturnType<typeof prepareHumanAuthoringResult>,
    binding: IAutoMovieMotionHumanBinding<Phase, Alias> | undefined,
  ): ReturnType<typeof prepareHumanAuthoringResult> {
    const warnings: IAutoMovieMotionHumanBinding["assemblyWarnings"] = binding?.assemblyWarnings;
    return warnings === undefined || warnings.length === 0
      ? result
      : withContactWarnings(result, { warnings });
  }
}
