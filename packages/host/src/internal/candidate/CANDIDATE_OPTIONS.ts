import type { IHostOption } from "../command/IHostOption";
import { CANDIDATE_MODES } from "./CANDIDATE_MODES";
import { CANDIDATE_OBSERVATIONS } from "./CANDIDATE_OBSERVATIONS";
import { CANDIDATE_PRODUCTIONS } from "./CANDIDATE_PRODUCTIONS";
import { CANDIDATE_REQUESTS } from "./CANDIDATE_REQUESTS";

/** Every option of the candidate operations. */
export const CANDIDATE_OPTIONS: readonly IHostOption[] = [
  {
    name: "output",
    modes: [...Object.values(CANDIDATE_MODES)],
    value: "<name>",
    text: "File-safe name of the output the record follows.",
  },
  {
    name: "at",
    modes: [...Object.values(CANDIDATE_MODES)],
    value: "<instant>",
    text: "ISO 8601 UTC instant of the step. Omit it to record the current instant.",
  },
  {
    name: "commission",
    modes: [CANDIDATE_MODES.open],
    value: "<kind>",
    text: "What was commissioned, in the production's own words: 1 to 64 letters, digits and hyphens, such as screenplay, motion-hint, direct-film or sound-mix. Rates are kept per name.",
  },
  {
    name: "production",
    modes: [CANDIDATE_MODES.open],
    value: "<mode>",
    text: `How it is produced: ${Object.keys(CANDIDATE_PRODUCTIONS).join(", ")}.`,
  },
  {
    name: "report",
    modes: [CANDIDATE_MODES.present],
    value: "<path>",
    text: "Render report that names the presented bytes.",
  },
  {
    name: "file",
    modes: [CANDIDATE_MODES.present],
    value: "<path>",
    text: "The presented file itself.",
  },
  {
    name: "mode",
    modes: [CANDIDATE_MODES.present],
    value: "<mode>",
    text: `How it was observed: ${Object.keys(CANDIDATE_OBSERVATIONS).join(", ")}.`,
  },
  {
    name: "scope",
    modes: [CANDIDATE_MODES.present],
    value: "<text>",
    text: "What the observation covered.",
  },
  {
    name: "decision",
    modes: [CANDIDATE_MODES.present],
    value: "<text>",
    text: "The decision made on the presented candidate.",
  },
  {
    name: "unresolved",
    modes: [CANDIDATE_MODES.present],
    value: "<text>",
    text: "A matter left open.",
    repeats: true,
  },
  {
    name: "cost",
    modes: [CANDIDATE_MODES.present],
    value: "<amount>",
    text: "Nonnegative decimal cost, with --cost-unit.",
  },
  {
    name: "cost-unit",
    modes: [CANDIDATE_MODES.present],
    value: "<unit>",
    text: "Unit of --cost.",
  },
  {
    name: "type",
    modes: [CANDIDATE_MODES.request],
    value: "<kind>",
    text: `What is requested: ${Object.keys(CANDIDATE_REQUESTS).join(", ")}.`,
  },
  {
    name: "note",
    modes: [CANDIDATE_MODES.request],
    value: "<text>",
    text: "What the request asks for.",
  },
  {
    name: "mark",
    modes: [CANDIDATE_MODES.request],
    value: "<path>",
    text: "Review mark that shows the requested place.",
  },
];
