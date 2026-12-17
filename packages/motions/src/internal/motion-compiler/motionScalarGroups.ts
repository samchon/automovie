import type {
  IAutoMovieMotionCall,
  IAutoMovieMotionCommand,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionOperand,
  IAutoMovieMotionParameter,
} from "@automovie/interface";

import type { IMotionBlock } from "./IMotionBlock";
import type { IMotionSignature } from "./IMotionSignature";
import { motionResources } from "./resources/motionResources";

/**
 * Group ordered arithmetic and effect-free scalar calls on the same slots.
 *
 * An input reference stands for its previous projection, never the object in
 * the caller's environment. Repeated reads of the same handle stay distinct.
 * A number's round-trip spelling identifies it except for negative zero.
 * No operation is demanded by this pass, including the group's first member.
 */
export function motionScalarGroups(
  commands: readonly IAutoMovieMotionCommand[],
  signatures: readonly IMotionSignature[],
  blocks: ReadonlyMap<IAutoMovieMotionDefinition, IMotionBlock>,
): readonly (number | undefined)[] | undefined {
  let groups: (number | undefined)[] | undefined;
  let expressions: Map<string, number> | undefined;
  let definitions: Map<IAutoMovieMotionDefinition, number> | undefined;
  function callKey(call: IAutoMovieMotionCall): string | undefined {
    if (call.port === undefined) return undefined;
    const body: IMotionBlock = blocks.get(call.definition)!;
    if (body.effects.order.length !== 0 || body.observed !== undefined)
      return undefined;
    // Every parameter must be bound to a prior scalar occurrence. A live
    // parameter cannot be read twice by inspecting its object identity.
    const slots: Map<string, number> = new Map();
    for (const argument of call.bindings) {
      if (
        argument.type !== "slot" ||
        signatures[argument.slot]!.result !== "scalar"
      )
        return undefined;
      // A computed argument can itself be a pure arithmetic or call alias.
      // Key by its proven equivalence class without demanding the first member.
      slots.set(argument.target, groups?.[argument.slot] ?? argument.slot);
    }
    definitions ??= new Map();
    const identity: number = definitions.get(call.definition) ??
      definitions.size;
    definitions.set(call.definition, identity);
    const operands: number[] = call.definition.parameters.map(
      (parameter: IAutoMovieMotionParameter): number => slots.get(parameter.name)!,
    );
    return `call ${identity} ${call.port} ${operands.join(",")}`;
  }
  function key(operand: IAutoMovieMotionOperand): string {
    if (operand.type === "slot")
      return `s${groups?.[operand.slot] ?? operand.slot}`;
    return Object.is(operand.value, -0) ? "-0" : String(operand.value);
  }
  for (const [slot, command] of commands.entries()) {
    const id: string | undefined = command.type === "compute"
      ? `${command.operator} ${key(command.left)} ${key(command.right)}`
      : command.type === "call"
        ? callKey(command)
        : undefined;
    if (id === undefined) {
      if (expressions !== undefined && expressions.size !== 0) {
        const signature: IMotionSignature = signatures[slot]!;
        signature.resources ??= motionResources(command, signature.result);
        if (signature.resources.order !== "data") expressions.clear();
      }
      continue;
    }
    const first: number | undefined = expressions?.get(id);
    if (first === undefined) (expressions ??= new Map()).set(id, slot);
    else {
      (groups ??= [])[first] = first;
      groups[slot] = first;
    }
  }
  return groups;
}
