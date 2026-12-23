import type { IHostOption } from "../command/IHostOption";

/** The options that apply only to `automovie render --draft`. */
export const RENDER_DRAFT_OPTIONS: readonly IHostOption[] = [
  {
    name: "overlay",
    value: null,
    text: "With --draft, draw the diagnostic witness cubes.",
  },
  {
    name: "size",
    value: "<width>x<height>",
    text: "With --draft, the even pixel size.",
    default: "480x270",
  },
  {
    name: "fps",
    value: "<rate>",
    text: "With --draft, source samples per second.",
    default: "15",
  },
  {
    name: "slow-motion",
    value: "<speed>",
    text: "With --draft, playback speed above zero and at most one. 0.2 stretches two seconds of source to ten.",
    default: "1",
  },
];
