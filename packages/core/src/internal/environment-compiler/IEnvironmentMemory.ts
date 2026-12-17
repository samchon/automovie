import type { IEnvironmentDrafted } from "./IEnvironmentDrafted";
import type { IEnvironmentModeled } from "./IEnvironmentModeled";
import type { IEnvironmentRun } from "./IEnvironmentRun";

/** What one compilation computed, for the next one to take where nothing changed. */
export interface IEnvironmentMemory {
  /** The names and seed that the runs were made under. */
  scope: string;

  /** Drafts by the text of their content. */
  drafts: Map<string, IEnvironmentDrafted>;

  /** Results by their key. */
  runs: Map<string, IEnvironmentRun>;

  /** Supplied models as the services read them. */
  readonly supplied: WeakMap<object, IEnvironmentModeled>;

  /** The number that stands for a supplied model in the text of a content. */
  readonly numbers: WeakMap<object, number>;

  /** How many supplied models have a number. */
  count: number;
}
