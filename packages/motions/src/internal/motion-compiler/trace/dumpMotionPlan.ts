import type { IAutoMovieMotionDefinition } from "@automovie/interface";

import type { IMotionProgram } from "../IMotionProgram";
import type { IMotionSignature } from "../IMotionSignature";
import { motionTraceText } from "./motionTraceText";

/** Print admitted blocks in lowering order without visiting lazy port or resource caches. */
export function dumpMotionPlan(program: IMotionProgram): string {
  const ids: Map<object, number> = new Map();
  for (const definition of program.blocks.keys()) ids.set(definition, ids.size);
  const lines: string[] = [`roots ${motionTraceText(program.roots, ids)}`];
  for (const [definition, block] of program.blocks) {
    const { name, parameters, outputs, commands }: IAutoMovieMotionDefinition = definition;
    lines.push(
      `block#${ids.get(definition)} ${motionTraceText({ name, parameters, outputs })}`,
    );
    lines.push(`  binding ${motionTraceText({
      demand: block.demand.order, effects: block.effects.order,
      observed: block.observed?.demand.order, observedEffects: block.observed?.effects.order,
    })}`);
    for (const [slot, command] of commands.entries()) {
      const { inputs, operands, result, effect }: IMotionSignature = block.signatures[slot]!;
      const description: string = motionTraceText({
        inputs,
        operands,
        result,
        effect,
        group: block.groups?.[slot],
        stages: block.humans.get(slot)?.signatures,
      });
      lines.push(`  [${slot}] ${motionTraceText(command, ids)} ${description}`);
    }
  }
  return lines.join("\n");
}
