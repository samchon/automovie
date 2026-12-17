import type { IAutoMovieMotionHumanComposition } from "@automovie/interface";

import type { IHumanCompositionSignature } from "./IHumanCompositionSignature";

/** Only an inspector needs a separate index over the already ordered execution. */
export function describeHumanComposition<Phase extends string, Alias extends string>(
  program: IAutoMovieMotionHumanComposition<Phase, Alias>,
  bindSupportedEnds: boolean = false,
): readonly IHumanCompositionSignature[] {
  const signatures: IHumanCompositionSignature[] = [
    program.timing.type === "sequence" || program.timing.type === "agreed" ||
    program.timing.type === "input"
      ? { type: program.timing.type, operands: [], guard: "entry" }
      : {
          type: program.timing.type === "summary" ? "summary" : "clock",
          ...(program.timing.type === "supported" && { supported: true }),
          index: program.timing.index,
          operands: [],
          guard: "entry",
        },
  ];
  let previous: number = 0;
  const positions: number[] = [];
  const first: number = (program.stages?.length ?? 0) + 1;
  for (const [i, part] of program.parts.entries())
    if (part.type === "input" && part.at === "beforeBase") {
      positions[first + i] = signatures.length;
      signatures.push({
        type: part.operation,
        index: part.index,
        previous,
        operands: [0],
        guard: "timed",
        ...(part.context === undefined ? {} : { context: part.context }),
        ...(part.stopOnRefusal && { stopOnRefusal: true as const }),
      });
      previous = signatures.length - 1;
    }
  const early: boolean = program.each?.at === "beforeBase";
  const group: number = signatures.length;
  if (early) appendGroup();
  for (const [i, part] of [program.base, ...program.parts].entries()) {
    if (part.type === "input" && part.at === "beforeBase") continue;
    positions[i === 0 ? 0 : first + i - 1] = signatures.length;
    if (part.type === "slot") {
      signatures.push({
        type: "slot",
        operands: [positions[part.slot]!],
        guard: "timed",
        ...(part.requires !== undefined && { requires: part.requires.map((
          slot: number,
        ): number => positions[slot]!) }),
        ...(part.events !== undefined && { events: part.events }),
      });
      continue;
    }
    signatures.push(part.type === "inputs"
      ? {
          type: "inputs",
          index: part.index,
          operands: part.over === undefined ? [0] : [0, ...part.over.map((
            slot: number,
          ): number => positions[slot]!)],
          guard: part.over === undefined ? "timed" : "over",
          previous,
        }
      : part.type === "input"
      ? {
          type: part.operation,
          ...(i === 0 && bindSupportedEnds && { bindEnds: true as const }),
          ...(part.stopOnRefusal && { stopOnRefusal: true as const }),
          ...(part.abortOnRefusal && { abortOnRefusal: true as const }),
          ...(part.skipEmpty && { skipEmpty: true as const }),
          index: part.index,
          ...(part.requires !== undefined && { requires: part.requires.map((
            slot: number,
          ): number => positions[slot]!) }),
          ...(part.context === undefined ? {} : { context: part.context }),
          operands: part.over === undefined ? [0] : [0, ...part.over.map((
            slot: number,
          ): number => positions[slot]!)],
          guard: part.over === undefined ? "timed" : "over",
          previous,
        }
      : part.type === "prepared"
      ? {
          type: "prepared", index: part.index, operands: [], guard: "timed", previous,
          ...(i === 0 && bindSupportedEnds && { bindEnds: true as const }),
          ...(part.requires !== undefined && { requires: part.requires.map((
            slot: number,
          ): number => positions[slot]!) }),
        }
      : { type: part.type, operands: [0], guard: "timed", previous,
          ...(part.type === "entered" && part.bindEnds && { bindEnds: true as const }) });
    previous = signatures.length - 1;
    if (i === 0 && program.stages !== undefined)
      for (const [index, stage] of program.stages.entries()) {
        positions[index + 1] = signatures.length;
        signatures.push({
          type: stage.operation,
          index: stage.index,
          previous,
          guard: "stage",
          operands: [0, previous],
          ...(stage.over !== undefined && { over: stage.over.map((
            slot: number,
          ): number => positions[slot]!) }),
          ...(stage.extend !== undefined && { extend: stage.extend.map((
            slot: number,
          ): number => positions[slot]!) }),
        });
        previous = signatures.length - 1;
      }
  }
  if (!early) appendGroup();
  const operands: number[] = [0, ...positions];
  if (program.each !== undefined) operands.push(early ? group : previous);
  if (program.tail !== undefined) {
    signatures.push({
      type: "tail",
      index: program.tail.index,
      operands: [],
      guard: "timed",
      previous,
    });
    previous = signatures.length - 1;
    operands.push(previous);
  }
  signatures.push({
    type: "compose",
    operands,
    ...(program.timing.type === "supported" && program.timing.events !== undefined && { phaseEvents: program.timing.events }),
    ...(program.bindBaseDefaults && { bindBaseDefaults: true as const }),
    ...(program.stages?.length && { stageWarnings: program.stageWarnings ?? "evaluation" }),
    ...(program.independentPrefix === undefined ? {} : { independentPrefix: program.independentPrefix }),
    ...(program.onBaseFailure === undefined ? {} : { onBaseFailure: program.onBaseFailure }),
    guard: "timed",
    previous,
  });
  return signatures;

  function appendGroup(): void {
    if (program.each === undefined) return;
    signatures.push({
      type: "each",
      operations: program.each.operations,
      index: program.each.index,
      previous,
      operands: program.each.over === undefined
        ? [0]
        : [
            0,
            ...program.each.over.map((slot: number): number => positions[slot]!),
          ],
      guard: program.each.over === undefined ? "timed" : "over",
    });
    previous = signatures.length - 1;
  }
}
