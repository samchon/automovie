import type { AutoMovieArchetypePalette } from "../../models/props/equipment/AutoMovieArchetypePalette";

/**
 * Estimated sizes of an artist's hand palette, a sheet of cloth and a length of
 * ribbon whose author states none, metres and kilograms.
 */
export const PALETTE_SIZES: Readonly<
  Record<AutoMovieArchetypePalette.Kind, AutoMovieArchetypePalette.ISize>
> = {
  palette: {
    width: 0.4,
    depth: 0.3,
    thickness: 0.005,
    held: 0.1,
    inset: 0.04,
    holdLength: 0.05,
    thumbHole: 0.025,
    mass: 0.3,
  },
  cloth: {
    width: 0.3,
    depth: 0.2,
    thickness: 0.001,
    held: 0.1,
    inset: 0.04,
    holdLength: 0.05,
    mass: 0.02,
  },
  ribbon: {
    width: 0.4,
    depth: 0.05,
    thickness: 0.001,
    held: 0.1,
    inset: 0.04,
    holdLength: 0.05,
    mass: 0.01,
  },
};
