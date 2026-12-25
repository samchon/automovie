import type { AutoMovieArchetypeFryingPan } from "../../models/props/household/AutoMovieArchetypeFryingPan";

/**
 * One skillet. The sizes are estimates that an author can state over. The
 * helper handle is absent here; its option states its own length.
 */
export const FRYING_PAN_REFERENCE: Readonly<
  Record<AutoMovieArchetypeFryingPan.PrimaryDimension, number>
> = {
  diameter: 0.28,
  depth: 0.05,
  floorDiameter: 0.22,
  wallThickness: 0.003,
  handleLength: 0.19,
  handleRise: 0.035,
  handleWidth: 0.035,
  handleThickness: 0.016,
  mass: 1.1,
};
