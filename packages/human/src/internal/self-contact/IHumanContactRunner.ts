import type { IHumanContactExecutor } from "./IHumanContactExecutor";

/**
 * Optional host-provided session runner supplying a deterministic
 * `IHumanContactExecutor` for self-contact preparation. Kept function-valued
 * so content hashing omits it without altering skin archive identity.
 */
export interface IHumanContactRunner {
  <T>(run: (executor: IHumanContactExecutor) => T): T;
}
