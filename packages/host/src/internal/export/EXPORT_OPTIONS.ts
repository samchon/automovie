import type { IHostOption } from "../command/IHostOption";

/** The options `automovie export` takes. */
export const EXPORT_OPTIONS: readonly IHostOption[] = [
  {
    name: "module",
    value: "<file>",
    text: "Module that exports the delivery.",
  },
  {
    name: "preview",
    value: null,
    text: "Print the report and write nothing.",
  },
  {
    name: "out",
    value: "<new-dir>",
    text: "New directory below an existing production folder.",
  },
  {
    name: "report",
    value: "<name.json>",
    text: "With --out, also write the report under this name in the directory.",
  },
  {
    name: "format",
    value: "<name>",
    text: "Format that replaces the module's own choice. A name it cannot be written in is refused with the list of those it can.",
  },
  {
    name: "strict",
    value: null,
    text: "Remove every loss the request grants, so any loss refuses the delivery.",
  },
  {
    name: "maximum-bytes",
    value: "<n>",
    text: "Byte cap. It can only tighten the request's delivery limit.",
  },
];
