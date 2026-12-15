import type { IHumanSkinContactExecutor } from "./IHumanSkinContactExecutor";

/** Session runner wrapping synchronous self-contact preparation over a CLI pool. */
export interface IHumanSkinContactRunner {
  <T>(run: (executor: IHumanSkinContactExecutor) => T): T;
}
