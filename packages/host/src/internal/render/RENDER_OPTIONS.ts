import type { IHostOption } from "../command/IHostOption";
import { PAGE_DRAW_OPTIONS } from "../page/PAGE_DRAW_OPTIONS";

/**
 * The options `automovie render` takes for itself in either mode. The capture
 * request grammar supplies the subject, the control passes and a draft's
 * inspection.
 */
export const RENDER_OPTIONS: readonly IHostOption[] = [
  {
    name: "draft",
    value: null,
    text: "Encode a bounded review clip through a film or inspection camera, in clay shade unless --shade is given.",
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
    value: "scene|transparent",
    text: "Draw the film, or its beauty layer alone with straight alpha and without --passes.",
    default: "scene",
  },
  {
    name: "track",
    value: "<id>@<frame>:<u>:<v>,...",
    text: "With --passes, points to follow, each named and placed at an output frame by fractions of the picture from its top-left corner. The controls record gives each point's position, depth and visibility at every frame. A cut or changed topology ends a track.",
  },
  {
    name: "flow",
    value: null,
    text: "With --passes, also write each output frame's forward optical flow to the next, in pixels, as Middlebury .flo files with a validity and a colour-wheel picture. A pixel with no counterpart in the next frame is unknown.",
  },
  {
    name: "checkpoint-dir",
    value: "<dir>",
    text: "With --checkpoint-identity, a folder that keeps each drawn frame, so a later render of the same inputs draws only the rest. A render of other inputs refuses the folder.",
  },
  {
    name: "checkpoint-identity",
    value: "<sha256>",
    text: "With --checkpoint-dir, the lowercase SHA-256 of a manifest of the exact source, dependencies, props, assets and browser installation.",
  },
];
