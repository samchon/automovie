import type { AutoMovieArchetypeLipstick } from "../../../../templates/props/AutoMovieArchetypeLipstick";

export const LIPSTICK_REFERENCE: Readonly<
  Pick<AutoMovieArchetypeLipstick.IParams, "exposure" | "tipDiameter" | "mass">
> = {
  exposure: 0.015,
  tipDiameter: 0.0126,
  mass: 0.02,
};
