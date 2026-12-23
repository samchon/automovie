import type { IHostOption } from "../command/IHostOption";
import { DEFAULT_LAYOUT } from "../production/layout/DEFAULT_LAYOUT";

/** The options `automovie doctor` takes. */
export const DOCTOR_OPTIONS: readonly IHostOption[] = [
  {
    name: "module",
    value: "<file>",
    text: `Module that offers the subjects. Omit it for automovie.layout.subjects in package.json, else ${DEFAULT_LAYOUT.subjects}.`,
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
