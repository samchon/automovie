import type { IHostOption } from "../command/IHostOption";
import { CANDIDATE_VALUES } from "./CANDIDATE_VALUES";

/** Every option of the candidate operations. */
export const CANDIDATE_OPTIONS: readonly IHostOption[] = [
  {
    name: "output",
    value: "<name>",
    text: "File-safe name of the output the record follows. Every operation except rate needs it.",
  },
  {
    name: "at",
    value: "<instant>",
    text: "ISO 8601 UTC instant of the step. Omit it to record the current instant. Every operation except rate takes it.",
  },
  {
    name: "commission",
    value: "<kind>",
    text: `What was commissioned: ${CANDIDATE_VALUES.commission.join(", ")}.`,
  },
  {
    name: "production",
    value: "<mode>",
    text: `How it is produced: ${CANDIDATE_VALUES.production.join(", ")}.`,
  },
  {
    name: "report",
    value: "<path>",
    text: "Render report that names the presented bytes.",
  },
  { name: "file", value: "<path>", text: "The presented file itself." },
  {
    name: "mode",
    value: "<mode>",
    text: `How it was observed: ${CANDIDATE_VALUES.mode.join(", ")}.`,
  },
  { name: "scope", value: "<text>", text: "What the observation covered." },
  {
    name: "decision",
    value: "<text>",
    text: "The decision made on the presented candidate.",
  },
  {
    name: "unresolved",
    value: "<text>",
    text: "A matter left open.",
    repeats: true,
  },
  {
    name: "cost",
    value: "<amount>",
    text: "Nonnegative decimal cost, with --cost-unit.",
  },
  { name: "cost-unit", value: "<unit>", text: "Unit of --cost." },
  {
    name: "type",
    value: "<kind>",
    text: `What is requested: ${CANDIDATE_VALUES.type.join(", ")}.`,
  },
  { name: "note", value: "<text>", text: "What the request asks for." },
  {
    name: "mark",
    value: "<path>",
    text: "Review mark that shows the requested place.",
  },
];
