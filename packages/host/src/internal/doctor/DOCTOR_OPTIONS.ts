import type { IHostOption } from "../command/IHostOption";

/** The options `automovie doctor` takes. */
export const DOCTOR_OPTIONS: readonly IHostOption[] = [
  {
    name: "module",
    value: "<file>",
    text: "Module that offers the subjects.",
    default: "src/subjects.ts",
  },
  {
    name: "subject",
    value: "<id>",
    text: "Inspect only this subject. Omit it to inspect every subject.",
  },
  {
    name: "props",
    value: "<json>",
    text: "JSON file subjects(props) is called with. Omit it to pass null.",
  },
];
