import type { IHostMode } from "./IHostMode";

/** One option of a production command, read by its parser and its help. */
export interface IHostOption {
  /** Name without the leading dashes. */
  readonly name: string;

  /** Placeholder of the value in help, or null for a switch. */
  readonly value: string | null;

  /** What the option decides, for help. */
  readonly text: string;

  /** The modes that read the option. Every mode reads it when absent. */
  readonly modes?: readonly IHostMode[];

  /** Value text read when the option is absent. */
  readonly default?: string;

  /** Whether the option may occur more than once. */
  readonly repeats?: true;
}
