import type { IHostOption } from "../command/IHostOption";
import { CANDIDATE_MODES } from "./CANDIDATE_MODES";
import { CANDIDATE_VALUES } from "./CANDIDATE_VALUES";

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
    text: `What was commissioned: ${CANDIDATE_VALUES.commission.join(", ")}.`,
  },
  {
    name: "production",
    modes: [CANDIDATE_MODES.open],
    value: "<mode>",
    text: `How it is produced: ${CANDIDATE_VALUES.production.join(", ")}.`,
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
    text: `How it was observed: ${CANDIDATE_VALUES.mode.join(", ")}.`,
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
    text: `What is requested: ${CANDIDATE_VALUES.type.join(", ")}.`,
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
