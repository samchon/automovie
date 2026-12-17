import { AutoMovieCoreDependency } from "@automovie/core";
import type {
  IAutoMovieMotionArgument,
  IAutoMovieMotionCall,
  IAutoMovieMotionCommand,
  IAutoMovieMotionDefinition,
  IAutoMovieMotionProgram,
  IAutoMovieMotionProgramError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IMotionBlock } from "./IMotionBlock";
import type { IMotionProgram } from "./IMotionProgram";
import type { IMotionSignature } from "./IMotionSignature";
import type { IMotionSourceScope } from "./IMotionSourceScope";
import { admitMotionDefinition } from "./admitMotionDefinition";
import { lowerMotionBlock } from "./lowerMotionBlock";
import { motionProgramError } from "./motionProgramError";
import { motionSignature } from "./motionSignature";
import { snapshotMotionProgram } from "./snapshotMotionProgram";

/** Index each shared definition once and order its calls before lowering effects. */
export function lowerMotionProgram(
  program: IAutoMovieMotionProgram,
  scope?: IMotionSourceScope,
): IAutoMovieResult<IMotionProgram, IAutoMovieMotionProgramError, null> {
  const errors: IAutoMovieMotionProgramError[] = [];
  const incomplete: Set<object> = new Set();
  const { roots }: IAutoMovieMotionProgram = snapshotMotionProgram(
    program,
    errors,
    incomplete,
    scope,
  );
  const index: Map<IAutoMovieMotionDefinition, number> = new Map();
  const definitions: IAutoMovieMotionDefinition[] = [];
  const paths: string[] = [];
  const calls: number[][] = [];
  const locations: string[][] = [];
  const signatures: (readonly IMotionSignature[])[] = [];
  // A selected port, delayed argument or guarded track can ask for a new
  // dependency closure after lowering. A shared definition can play both roles.
  const selectable: Set<IAutoMovieMotionDefinition> = new Set();
  const declarations: Map<IAutoMovieMotionCommand, IMotionSignature> = new Map();
  let observations: boolean = false;
  function signatureOf(command: IAutoMovieMotionCommand): IMotionSignature {
    const known: IMotionSignature | undefined = declarations.get(command);
    if (known !== undefined) return known;
    const signature: IMotionSignature = motionSignature(command);
    if (!observations)
      observations =
        signature.inputs.some((
        input: IMotionSignature["inputs"][number],
      ): boolean => input[3] === "live");
    declarations.set(command, signature);
    return signature;
  }
  function register(
    definition: IAutoMovieMotionDefinition,
    path: string,
  ): number {
    const known: number | undefined = index.get(definition);
    if (known !== undefined) return known;
    const slot: number = definitions.length;
    index.set(definition, slot);
    definitions.push(definition);
    paths.push(path);
    return slot;
  }
  if (incomplete.size === 0)
    for (const [i, root] of roots.entries()) register(root, `roots[${i}]`);
  else
    for (const key of Object.keys(roots)) {
      const root: IAutoMovieMotionDefinition = roots[Number(key)]!;
      if (!incomplete.has(root)) register(root, `roots[${key}]`);
    }
  const rootCount: number = definitions.length;
  for (const [i, definition] of definitions.entries()) {
    const path: string = paths[i]!;
    if (i < rootCount)
      for (const [j, parameter] of definition.parameters.entries())
        if (
          parameter.type === "leggedMove" ||
          parameter.type === "ackermannDrive"
        )
          errors.push(motionProgramError(
            `${path}.parameters[${j}].type`, definition.name, parameter.type,
            "A root cannot receive a caller's movement.", "Use a nested definition or solve the movement here.",
          ));
    signatures.push(
      admitMotionDefinition(definition, path, errors, signatureOf, scope?.owned),
    );
    const edges: number[] = [];
    const sources: string[] = [];
    for (const [j, command] of definition.commands.entries()) {
      if (command.type === "composeFrame") selectable.add(definition);
      const children: readonly IAutoMovieMotionCall[] | undefined = signatures[i]![j]!.children;
      if (children === undefined) continue;
      for (const [k, child] of children.entries()) {
        if (child.port !== undefined) selectable.add(child.definition);
        if (
          child.bindings.some((pair: IAutoMovieMotionArgument): boolean => pair.type !== "input")
        )
          selectable.add(definition);
        const field: string = command.type === "choice"
          ? `.cases[${k}].call`
          : command.type === "repeat"
            ? ".body"
            : "";
        const source: string = `${path}.commands[${j}]${field}.definition`;
        edges.push(register(child.definition, source));
        sources.push(source);
      }
    }
    calls.push(edges);
    locations.push(sources);
  }
  const blocks: Map<IAutoMovieMotionDefinition, IMotionBlock> = new Map();
  if (calls.every((edges: number[]): boolean => edges.length === 0)) {
    if (errors.length !== 0) return { success: false, value: null, errors };
    for (const [slot, definition] of definitions.entries())
      blocks.set(definition, lowerMotionBlock(definition, signatures[slot]!, blocks, selectable.has(definition), scope));
    return { success: true, value: { roots, blocks } };
  }
  const graph: ReturnType<typeof AutoMovieCoreDependency.prepare> = AutoMovieCoreDependency.prepare(
    calls,
  );
  if (!graph.success) {
    for (const error of graph.errors) {
      const row: number = error.witness.at(-2)!;
      const column: number = calls[row]!.indexOf(error.witness.at(-1)!);
      errors.push(
        motionProgramError(
          locations[row]![column]!,
          definitions[row]!.name,
          error.witness.map((slot: number): string => definitions[slot]!.name),
          "The call path re-enters a definition already being evaluated.",
          "Remove the recursive call or use a bounded repeat.",
        ),
      );
    }
    return { success: false, value: null, errors };
  }
  if (errors.length !== 0) return { success: false, value: null, errors };
  const order: ReturnType<typeof graph.value.select> = graph.value.select([
    ...index.values(),
  ]);
  if (!order.success)
    throw new Error("The admitted definition graph lost a declared root.");
  let singlePass: Map<number, Set<number>> | undefined;
  if (observations) {
    // Fixed child arguments can be projected before the child's first effect.
    // A live verdict must stay after its own observation even when it selects
    // constants. Follow that edge without tainting independent return ports.
    const live: Map<IAutoMovieMotionDefinition, Set<number>> = new Map();
    for (const index of order.value) {
      const definition: IAutoMovieMotionDefinition = definitions[index]!;
      let slots: Set<number> | undefined;
      for (const [slot, signature] of signatures[index]!.entries()) {
        const command: IAutoMovieMotionCommand = definition.commands[slot]!;
        let observed: boolean = signature.inputs.some((
          input: IMotionSignature["inputs"][number],
        ): boolean =>
          input[3] === "live");
        for (const [operand] of signature.operands)
          if (slots?.has(operand)) observed = true;
        for (const [i, call] of (signature.children ?? []).entries()) {
          if (
            call.port !== undefined &&
            live.get(call.definition)?.has(call.definition.outputs[call.port]!)
          ) {
            observed = true;
            if (command.type === "repeat" && command.carry !== undefined) {
              if (command.count.type === "slot") {
                const guarded: Set<number> = singlePass?.get(index) ??
                  new Set();
                guarded.add(slot);
                (singlePass ??= new Map()).set(index, guarded);
              } else if (command.count.value > 1) errors.push(motionProgramError(
                `${paths[index]}.commands[${slot}].carry`, command.source, command.carry,
                "A live return cannot supply the next iteration's fixed scalar argument.",
                "Carry a fixed scalar port or read the observation inside each iteration.",
              ));
            }
          }
          if (slots === undefined) continue;
          for (const [j, pair] of call.bindings.entries()) {
            if (
              pair.type !== "slot" ||
              !slots.has(pair.slot) ||
              signatures[index]![pair.slot]!.result !== "scalar"
            )
              continue;
            const stem: string = command.type === "choice"
              ? `.cases[${i}].call`
              : command.type === "repeat"
                ? ".body"
                : "";
            errors.push(
              motionProgramError(
                `${paths[index]}.commands[${slot}]${stem}.bindings[${j}].slot`,
                command.source,
                pair.slot,
                "A live observation cannot supply a fixed scalar argument.",
                "Bind a fixed scalar or move the consumer into each selected branch.",
              ),
            );
          }
        }
        if (observed) (slots ??= new Set()).add(slot);
      }
      if (slots !== undefined) live.set(definition, slots);
    }
    if (errors.length !== 0) return { success: false, value: null, errors };
  }
  for (const slot of order.value) {
    const definition: IAutoMovieMotionDefinition = definitions[slot]!;
    const block: IMotionBlock = lowerMotionBlock(
      definition,
      signatures[slot]!,
      blocks,
      selectable.has(definition),
      scope,
    );
    const guarded: Set<number> | undefined = singlePass?.get(slot);
    blocks.set(
      definition,
      guarded === undefined ? block : { ...block, singlePass: guarded },
    );
  }
  return { success: true, value: { roots, blocks } };
}
