import type { AutoMovieArchetypeSculptingStand } from "../../models/props/household/AutoMovieArchetypeSculptingStand";

/** An authored layout to work at standing; no stand was measured. */
export const SCULPTING_STAND_REFERENCE: Readonly<
  Record<AutoMovieArchetypeSculptingStand.Dimension, number>
> = {
  height: 1.05,
  discDiameter: 0.35,
  discThickness: 0.025,
  columnDiameter: 0.05,
  baseDiameter: 0.45,
  baseThickness: 0.03,
  mass: 14,
};
