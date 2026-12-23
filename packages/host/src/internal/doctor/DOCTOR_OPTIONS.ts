import type { IHostOption } from "../command/IHostOption";
import { DEFAULT_LAYOUT } from "../production/layout/DEFAULT_LAYOUT";
import { DOCTOR_FRAME_LIMIT } from "./DOCTOR_FRAME_LIMIT";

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
  {
    name: "time",
    value: "<seconds>",
    text: `Inspect this second. Omit --time and --every to inspect the first and the last frame and those that show an action's event, a cue, a named instant or the beginning or end of a shot, at most ${DOCTOR_FRAME_LIMIT}.`,
    repeats: true,
  },
  {
    name: "every",
    value: "<seconds>",
    text: "Inspect the whole scene at this interval.",
  },
  {
    name: "budget-ms",
    value: "<ms>",
    text: "Mark each preparation whose own time is above this. Omit it to mark none.",
  },
];
