import type { IHostOption } from "../command/IHostOption";
import { PAGE_DRAW_OPTIONS } from "../page/PAGE_DRAW_OPTIONS";
import { CAPTURE_MODES } from "./CAPTURE_MODES";
import { RETAINED_FRAME_DEFAULT } from "./RETAINED_FRAME_DEFAULT";
import { RETAINED_FRAME_MAXIMUM } from "./RETAINED_FRAME_MAXIMUM";

/**
 * The options `automovie capture` takes for itself. Every other option is a
 * key of the capture request grammar.
 */
export const CAPTURE_OPTIONS: readonly IHostOption[] = [
  {
    name: "module",
    value: "<file>",
    text: "Module whose subjects(props) the page draws.",
  },
  {
    name: "file",
    value: "<video>",
    text: "Encoded video whose own frames are captured instead of a subject.",
  },
  {
    name: "props",
    modes: [CAPTURE_MODES.module],
    value: "<json>",
    text: "JSON file subjects(props) is called with. Omit it to pass null.",
  },
  {
    name: "out",
    modes: [CAPTURE_MODES.module, CAPTURE_MODES.file],
    value: "<dir>",
    text: "Folder to write. Omit it to use the subject's own folder, which the command prints.",
  },
  ...PAGE_DRAW_OPTIONS.map(
    (option: IHostOption): IHostOption => ({
      ...option,
      modes: [CAPTURE_MODES.module],
    }),
  ),
  {
    name: "resume",
    modes: [CAPTURE_MODES.module],
    value: null,
    text: "Reuse the stills that an interrupted capture of the same plan and source proved.",
  },
  {
    name: "world-root",
    modes: [CAPTURE_MODES.module],
    value: "<role>=<path>",
    text: "Seal the root node at an inspection path under a role, to compare it across takes. The path's first name is its entity.",
  },
  {
    name: "retained",
    value: "<record>",
    text: "Read the stills a finished capture kept for its --subject and print them as one JSON line. Exits 1 when one is unavailable.",
  },
  {
    name: "record-sha256",
    modes: [CAPTURE_MODES.retained],
    value: "<hex>",
    text: "The record's expected SHA-256.",
  },
  {
    name: "frames",
    modes: [CAPTURE_MODES.retained],
    value: "<first>:<end>",
    text: "The native frames from the first up to but not including the end.",
  },
  {
    name: "limit",
    modes: [CAPTURE_MODES.retained],
    value: "<n>",
    text: `The most frames printed, from 1 to ${RETAINED_FRAME_MAXIMUM}.`,
    default: String(RETAINED_FRAME_DEFAULT),
  },
  {
    name: "view",
    modes: [CAPTURE_MODES.retained],
    value: "<view>",
    text: "The recorded view. Omit it for film in a drawn record and file in a video's.",
  },
  {
    name: "pass",
    modes: [CAPTURE_MODES.retained],
    value: "<pass>",
    text: "The recorded pass.",
    default: "beauty",
  },
  {
    name: "projection-key",
    modes: [CAPTURE_MODES.retained],
    value: "<key>",
    text: "The camera of a drawn record.",
  },
  {
    name: "video-sha256",
    modes: [CAPTURE_MODES.retained],
    value: "<hex>",
    text: "With --stream, the expected SHA-256 of the captured video.",
  },
  {
    name: "stream",
    modes: [CAPTURE_MODES.retained],
    value: "<n>",
    text: "The index of the video stream the record decoded.",
  },
  {
    name: "review-rate",
    value: "<n>[/<d>]",
    text: "Plan the frames to review in a source of this frame rate and print them as one JSON line.",
  },
  {
    name: "review-frames",
    modes: [CAPTURE_MODES["review-rate"]],
    value: "<first>:<last>",
    text: "The native frames to cover, both ends included.",
  },
  {
    name: "decisive",
    modes: [CAPTURE_MODES["review-rate"]],
    value: "<a>:<b>,...",
    text: "Native intervals whose every frame is kept, both ends included.",
  },
];
