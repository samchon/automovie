import { AutoMovieCoreDependency } from "@automovie/core";
import type {
  IAutoMovieMotionArgument,
  IAutoMovieMotionDefinition,
} from "@automovie/interface";

import type { IMotionBlock } from "./IMotionBlock";
import type { IMotionCallDemand } from "./IMotionCallDemand";
import type { IMotionOrder } from "./IMotionOrder";
import type { IMotionSelection } from "./IMotionSelection";
import type { IMotionSignature } from "./IMotionSignature";
import type { IMotionSourceScope } from "./IMotionSourceScope";
import type { IHumanCompositionPlan } from "./composition/IHumanCompositionPlan";
import { lowerHumanComposition } from "./composition/lowerHumanComposition";
import { motionScalarGroups } from "./motionScalarGroups";
import { motionTaskOrder } from "./motionTaskOrder";
import { selectMotionInputs } from "./selectMotionInputs";

/** Preselect both ordinary and effects-only demand without expanding call products. */
export function lowerMotionBlock(
  definition: IAutoMovieMotionDefinition,
  signatures: readonly IMotionSignature[],
  blocks: ReadonlyMap<IAutoMovieMotionDefinition, IMotionBlock>,
  selectable: boolean,
  scope?: IMotionSourceScope,
): IMotionBlock {
  const edges: number[][] = [];
  const mandatory: number[] = [];
  let events: number[] | undefined;
  let frameInputs: Set<number> | undefined;
  const humans: Map<number, IHumanCompositionPlan<string, string>> = new Map();
  for (const [slot, command] of definition.commands.entries()) {
    const signature: IMotionSignature = signatures[slot]!;
    if (command.type === "capture")
      (frameInputs ??= new Set()).add(command.movement);
    if (command.type === "composeFrame")
      (frameInputs ??= new Set()).add(command.local);
    for (const call of signature.children ?? [])
      for (const pair of call.bindings)
        if (
          pair.type === "slot" &&
          signatures[pair.slot]!.result === "ackermannDrive"
        )
          (frameInputs ??= new Set()).add(pair.slot);
    const row: number[] = [];
    for (const [operand] of signature.operands) row.push(operand);
    // Optional delivery must not make an unused branch selector mandatory.
    // All data edges point backwards. Stable ready order therefore also
    // preserves the authored order of subscribed events among other effects.
    let required: boolean = signature.effect && command.type !== "emit";
    let observed: boolean = command.type === "emit";
    if (signature.children !== undefined)
      for (const child of signature.children) {
        const nested: IMotionBlock = blocks.get(child.definition)!;
        if (nested.effects.order.length !== 0) required = true;
        if (nested.observed !== undefined) observed = true;
      }
    if (required) {
      const previous: number | undefined = mandatory.at(-1);
      if (previous !== undefined) row.push(previous);
      mandatory.push(slot);
    }
    if (observed) (events ??= []).push(slot);
    if (command.type === "compose")
      humans.set(slot, lowerHumanComposition(command.law, scope?.owned === command.law && scope.bindSupportedEnds === true));
    edges.push(row);
  }
  const requested: Set<number> = new Set(definition.outputs);
  const ordered: ReturnType<typeof AutoMovieCoreDependency.prepare> | undefined = edges.length > 1
    ? AutoMovieCoreDependency.prepare(edges)
    : undefined;
  if (ordered !== undefined && !ordered.success)
    throw new Error("An admitted operand must refer to an earlier command.");
  const graph: IMotionBlock["graph"] = ordered?.value;
  function select(roots: readonly number[]): readonly number[] {
    if (graph === undefined || roots.length === 0)
      return roots.length === 0 ? [] : [0];
    const selected: ReturnType<typeof graph.select> = graph.select(roots);
    if (!selected.success) throw new Error("An admitted root must exist.");
    return selected.value;
  }
  function policy(subscribed: boolean, roots: readonly number[]): IMotionOrder {
    let calls: Map<number, IMotionCallDemand> | undefined;
    for (const [slot, command] of definition.commands.entries()) {
      if (command.type !== "call" || command.bindings.length === 0) continue;
      const child: IMotionBlock = blocks.get(command.definition)!;
      const mode: IMotionOrder = subscribed ? (child.observed ?? child) : child;
      const result: IMotionSelection = command.port === undefined
        ? mode.demand
        : motionTaskOrder(
            child,
            command.definition.outputs[command.port]!,
            true,
            mode,
          );
      if (mode.effects.reads === undefined && result.reads === undefined)
        continue;
      const effects: IAutoMovieMotionArgument[] = [];
      const output: IAutoMovieMotionArgument[] = [];
      for (const pair of command.bindings) {
        if (mode.effects.reads?.has(pair.target)) effects.push(pair);
        if (result.reads?.has(pair.target)) output.push(pair);
      }
      (calls ??= new Map()).set(slot, { effects, output });
    }
    const effects: IMotionSelection = selectMotionInputs(
      definition,
      signatures,
      calls,
      select(roots),
      [],
    );
    const demand: IMotionSelection = requested.size === 0
      ? effects
      : selectMotionInputs(
          definition,
          signatures,
          calls,
          select([...roots, ...requested]),
          definition.outputs,
        );
    return { calls, effects, demand };
  }
  return {
    definition,
    signatures,
    ...(selectable && graph !== undefined && { graph }),
    ...(frameInputs === undefined ? {} : { frameInputs }),
    ...policy(false, mandatory),
    ...(events !== undefined && { observed: policy(true, [...mandatory, ...events]) }),
    groups: edges.length <= 1
      ? undefined
      : motionScalarGroups(definition.commands, signatures, blocks),
    requested,
    humans,
  };
}
