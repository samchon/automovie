import type { IHostOption } from "../command/IHostOption";
import { PAGE_DRAW_OPTIONS } from "../page/PAGE_DRAW_OPTIONS";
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
    value: "<json>",
    text: "With --module, the JSON file subjects(props) is called with. Omit it to pass null.",
  },
  {
    name: "out",
    value: "<dir>",
    text: "Folder to write. Omit it to use the subject's own folder, which the command prints.",
  },
  ...PAGE_DRAW_OPTIONS,
  {
    name: "resume",
    value: null,
    text: "With --module, reuse the stills that an interrupted capture of the same plan and source proved.",
  },
  {
    name: "world-root",
    value: "<role>=<path>",
    text: "With --module, seal the root node at an inspection path under a role, to compare it across takes. The path's first name is its entity.",
  },
  {
    name: "retained",
    value: "<record>",
    text: "Read the stills a finished capture kept for its --subject and print them as one JSON line. Exits 1 when one is unavailable.",
  },
  {
    name: "record-sha256",
    value: "<hex>",
    text: "With --retained, the record's expected SHA-256.",
  },
  {
    name: "frames",
    value: "<first>:<end>",
    text: "With --retained, the native frames from the first up to but not including the end.",
  },
  {
    name: "limit",
    value: "<n>",
    text: `With --retained, the most frames printed, from 1 to ${RETAINED_FRAME_MAXIMUM}.`,
    default: String(RETAINED_FRAME_DEFAULT),
  },
  {
    name: "view",
    value: "<view>",
    text: "With --retained, the recorded view. Omit it for film in a drawn record and file in a video's.",
  },
  {
    name: "pass",
    value: "<pass>",
    text: "With --retained, the recorded pass.",
    default: "beauty",
  },
  {
    name: "projection-key",
    value: "<key>",
    text: "With --retained, the camera of a drawn record.",
  },
  {
    name: "video-sha256",
    value: "<hex>",
    text: "With --retained and --stream, the expected SHA-256 of the captured video.",
  },
  {
    name: "stream",
    value: "<n>",
    text: "With --retained, the index of the video stream the record decoded.",
  },
  {
    name: "review-rate",
    value: "<n>[/<d>]",
    text: "Plan the frames to review in a source of this frame rate and print them as one JSON line.",
  },
  {
    name: "review-frames",
    value: "<first>:<last>",
    text: "With --review-rate, the native frames to cover, both ends included.",
  },
  {
    name: "decisive",
    value: "<a>:<b>,...",
    text: "With --review-rate, native intervals whose every frame is kept, both ends included.",
  },
];
