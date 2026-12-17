import type { IModelErrorInput } from "../model-compiler/IModelErrorInput";

/**
 * A finding on an entry's content. Its axis and path start at the content, and
 * the compiler adds the entry's name, because equal contents are judged once.
 */
export type IEnvironmentFinding = Omit<IModelErrorInput, "archetype">;
