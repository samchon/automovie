import type { IHostCommand } from "./IHostCommand";
import { formatHelpRows } from "./formatHelpRows";

/** List the production commands with their summaries. */
export function formatHostHelp(commands: readonly IHostCommand[]): string {
  return `${[
    "Production commands:",
    ...formatHelpRows(
      commands.map(({ name, summary }: IHostCommand): [string, string] => [
        name,
        summary,
      ]),
    ),
    "",
    "Run automovie <command> --help for a command's forms and options.",
  ].join("\n")}\n`;
}
