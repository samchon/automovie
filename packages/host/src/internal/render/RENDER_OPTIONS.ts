import type { IHostOption } from "../command/IHostOption";
import { PAGE_DRAW_OPTIONS } from "../page/PAGE_DRAW_OPTIONS";
import { RENDER_MODES } from "./RENDER_MODES";

/**
 * The options `automovie render` takes for itself. The capture request grammar
 * supplies the subject, the control passes and a draft's inspection.
 */
export const RENDER_OPTIONS: readonly IHostOption[] = [
  {
    name: "draft",
    value: null,
    text: "Encode a bounded review clip through a film or inspection camera.",
  },
  {
    name: "module",
    value: "<file>",
    text: "Module whose subjects(props) the page draws.",
  },
  {
    name: "props",
    value: "<json>",
    text: "JSON file subjects(props) is called with. Omit it to pass null.",
  },
  {
    name: "out",
    value: "<dir>",
    text: "Folder to write. Omit it to use the subject's own folder, which the command prints.",
  },
  ...PAGE_DRAW_OPTIONS,
  {
    name: "background",
    modes: [RENDER_MODES.film],
    value: "scene|transparent",
    text: "Draw the film, or its beauty layer alone with straight alpha. With --passes, each guide of a layer keeps in alpha where it drew something.",
    default: "scene",
  },
  {
    name: "delivery",
    modes: [RENDER_MODES.film],
    value: "<name>",
    text: "In place of --background, the delivery to write: film, layer, or one that automovie.deliveries in package.json declares with a base, suffix, format, crf, audio and checks.",
  },
  {
    name: "track",
    modes: [RENDER_MODES.film],
    value: "<id>@<frame>:<u>:<v>,...",
    text: "With --passes, points to follow, each named and placed at an output frame by fractions of the picture from its top-left corner. The controls record gives each point's position, depth and visibility at every frame. A cut or changed topology ends a track.",
  },
  {
    name: "landmarks",
    modes: [RENDER_MODES.film],
    value: "<json>",
    text: "With --passes pose --pose coco-wholebody, a JSON file with the list of surface points drawn as its foot and face keypoints, each an index and a site.",
  },
  {
    name: "flow",
    modes: [RENDER_MODES.film],
    value: null,
    text: "With --passes, also write each output frame's forward optical flow to the next, in pixels, as Middlebury .flo files with a validity and a colour-wheel picture. A pixel with no counterpart in the next frame is unknown.",
  },
  {
    name: "checkpoint-dir",
    modes: [RENDER_MODES.film],
    value: "<dir>",
    text: "Folder that keeps each drawn frame, so a later render of the same inputs draws only the rest. Every file of the production counts as an input except packages and what lies in --out, the layout's folders of films, stills and records, and its cache. Changed inputs start a new folder below this one. The old ones stay until automovie.checkpoints in package.json limits them: maximumBytes for all together and maximumDays since the last use.",
  },
  {
    name: "checkpoint-identity",
    modes: [RENDER_MODES.film],
    value: "<sha256>",
    text: "With --checkpoint-dir, your own lowercase SHA-256 of the exact source, dependencies, props, assets and browser installation, in place of the host's. The folder then serves this one set of inputs and refuses others.",
  },
  {
    name: "shade",
    modes: [RENDER_MODES.draft],
    value: "<shade>",
    text: "Shade of the clip. Clay shows staging and motion without the materials.",
    default: "clay",
  },
  {
    name: "overlay",
    modes: [RENDER_MODES.draft],
    value: null,
    text: "Draw the diagnostic witness cubes.",
  },
  {
    name: "size",
    modes: [RENDER_MODES.draft],
    value: "<width>x<height>",
    text: "Even pixel size. Omit it for the subject's own size.",
  },
  {
    name: "fps",
    modes: [RENDER_MODES.draft],
    value: "<rate>",
    text: "Source samples per second. Omit it for the subject's own rate.",
  },
  {
    name: "slow-motion",
    modes: [RENDER_MODES.draft],
    value: "<speed>",
    text: "Playback speed above zero and at most one. 0.2 stretches two seconds of source to ten.",
    default: "1",
  },
];
