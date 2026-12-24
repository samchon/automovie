import type { AutoMovieArchetypeSpectacles } from "../../models/props/equipment/AutoMovieArchetypeSpectacles";

/** Authored colors of a pair of spectacles, which its author may replace. */
export const SPECTACLES_COLORS: Readonly<
  Record<
    AutoMovieArchetypeSpectacles.Style,
    Readonly<Record<AutoMovieArchetypeSpectacles.Colored, string>>
  >
> = {
  eyeglasses: { frame: "#1d1f22", lens: "#1d1f22", pads: "#d9dde2" },
  sunglasses: { frame: "#1d1f22", lens: "#11151b", pads: "#d9dde2" },
  reading: { frame: "#1d1f22", lens: "#2c3038", pads: "#d9dde2" },
};
