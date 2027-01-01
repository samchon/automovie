import type { AutoMovieArchetypePendantLamp } from "../../../templates/props/AutoMovieArchetypePendantLamp";

export const PENDANT_LAMP_SIZES: Readonly<Record<AutoMovieArchetypePendantLamp.PartDimension | "mass", number>> = {
  height: 11 * 0.0254,
  shade: 15 * 0.0254,
  cord: 4 * 0.3048 + 11 * 0.0254,
  wire: 0.006,
  wall: 0.001,
  mass: 1.36,
};
