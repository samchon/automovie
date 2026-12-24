import type { IHostCommand } from "./IHostCommand";
import type { IHostMode } from "./IHostMode";
import type { IHostOption } from "./IHostOption";
import { formatHelpRows } from "./formatHelpRows";
import { wrapHelpText } from "./wrapHelpText";

/** Write one command's forms, options and notes from its record. */
export function formatHostCommandHelp(command: IHostCommand): string {
  return `${[
    ...wrapHelpText(command.summary, 80),
    "",
    "Usage:",
    ...command.forms.map((form: string): string => `  automovie ${form}`),
    ...(command.options.length === 0
      ? []
      : [
          "",
          "Options:",
          ...formatHelpRows(
            command.options.map((option: IHostOption): [string, string] => [
              `--${option.name}${option.value === null ? "" : ` ${option.value}`}`,
              `${option.text}${option.repeats === true ? " Repeatable." : ""}${describeModes(option)}${option.default === undefined ? "" : ` [default: ${option.default}]`}`,
            ]),
          ),
        ]),
    ...(command.notes ?? []).flatMap((note: string): string[] => [
      "",
      ...wrapHelpText(note, 80),
    ]),
  ].join("\n")}\n`;
}

/** Name the modes that read an option, unless the option itself selects one. */
function describeModes(option: IHostOption): string {
  const names: readonly string[] = (option.modes ?? []).map(
    (mode: IHostMode): string => mode.name,
  );
  return names.length === 0 || names.includes(`--${option.name}`)
    ? ""
    : ` (${names.join(" or ")} only)`;
}
