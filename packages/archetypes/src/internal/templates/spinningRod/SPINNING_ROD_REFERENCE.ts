import type { AutoMovieArchetypeSpinningRod } from "../../../templates/props/tool/AutoMovieArchetypeSpinningRod";

export const SPINNING_ROD_REFERENCE: Readonly<Pick<AutoMovieArchetypeSpinningRod.IParams, AutoMovieArchetypeSpinningRod.StatedDimension | "maximumLength">> = {
  length: 2.1, maximumLength: 2.4, mass: 0.4, gripDiameter: 0.025, retrieve: 0.75, crank: 0.05,
};
