import type { IHostCommandContext } from "./IHostCommandContext";
import type { IHostOption } from "./IHostOption";

/** One production command: its name, its help and the operation it runs. */
export interface IHostCommand {
  /** The word that selects the command. */
  readonly name: string;

  /** One sentence for the command list. */
  readonly summary: string;

  /** Each way to call the command, written after `automovie`. */
  readonly forms: readonly string[];

  /** Options the command reads for itself. */
  readonly options: readonly IHostOption[];

  /** Paragraphs that help prints after the options. */
  readonly notes?: readonly string[];

  /** Load the operation's modules, run it and return the exit status. */
  run(context: IHostCommandContext): Promise<number>;
}
