import type { IHostOption } from "../../command/IHostOption";
import { DEFAULT_LAYOUT } from "../layout/DEFAULT_LAYOUT";

/** The options `automovie check` takes. */
export const CHECK_OPTIONS: readonly IHostOption[] = [
  {
    name: "module",
    value: "<file>",
    text: `Module whose default export lists the check targets. Omit it for automovie.layout.checks in package.json, else ${DEFAULT_LAYOUT.checks}.`,
  },
  {
    name: "subject",
    value: "<id>",
    text: "A target the module defines. Needed when it defines more than one.",
    repeats: true,
  },
  {
    name: "only",
    value: "<check>",
    text: "Limit the selection to the named check.",
    repeats: true,
  },
  {
    name: "run",
    value: null,
    text: "Execute the selected measurements and validations and refresh configured captures. Without it, check reads the evidence already recorded.",
  },
  {
    name: "require",
    value: "<stage>",
    text: "Gate a stage: also evaluate every check the stage requires of each selected target, and exit 1 unless all passed. --only limits what runs, not the gate.",
  },
  { name: "json", value: null, text: "Print the report as JSON." },
];
