import { keyModelShape } from "../model-compiler/keyModelShape";
import type { IEnvironmentMemory } from "./IEnvironmentMemory";

/**
 * The text that two equal contents share and no two different ones do. A supplied
 * model is compared by identity, because nothing of it is declared.
 */
export function keyEnvironmentContent(
  memory: IEnvironmentMemory,
  content: object,
): string {
  return keyModelShape(content, (value: unknown): unknown => {
    if (
      typeof value !== "object" ||
      value === null ||
      !("type" in value && value.type === "compiled") ||
      !("model" in value && typeof value.model === "object") ||
      value.model === null
    )
      return value;
    let number: number | undefined = memory.numbers.get(value.model);
    if (number === undefined) {
      number = memory.count++;
      memory.numbers.set(value.model, number);
    }
    return { type: value.type, model: number };
  });
}
