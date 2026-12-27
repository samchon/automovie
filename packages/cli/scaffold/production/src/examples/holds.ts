import type { IAutoMovieDirections } from "@automovie/interface";

/** A hand that leads a thing and gives a little. The degrees here and below are chosen, not measured. */
export const FIRM: IAutoMovieDirections = {
  x: { type: "held", value: 0 },
  y: { type: "held", value: 0 },
  z: { type: "held", value: 0 },
  turnX: { type: "bounded", least: -15, most: 15 },
  turnY: { type: "bounded", least: -15, most: 15 },
  turnZ: { type: "bounded", least: -15, most: 15 },
};

/** Skin on skin: it stays on its place, tilts and may turn about its normal. */
export const LAID: IAutoMovieDirections = {
  ...FIRM,
  turnX: { type: "bounded", least: -40, most: 40 },
  turnY: { type: "open" },
  turnZ: { type: "bounded", least: -40, most: 40 },
};
