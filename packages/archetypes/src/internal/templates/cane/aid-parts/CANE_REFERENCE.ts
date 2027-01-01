import type { AutoMovieArchetypeCane } from "../../../../templates/props/AutoMovieArchetypeCane";

export const CANE_REFERENCE: Readonly<
  Pick<AutoMovieArchetypeCane.IHandleParams, "handleLength" | "handleDiameter" | "mass">
> = {
  handleDiameter: 0.032,
  handleLength: 0.13,
  mass: 0.39,
};
