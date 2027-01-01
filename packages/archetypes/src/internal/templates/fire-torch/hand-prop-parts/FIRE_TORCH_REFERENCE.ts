import type { AutoMovieArchetypeFireTorch } from "../../../../templates/props/AutoMovieArchetypeFireTorch";

export const FIRE_TORCH_REFERENCE: Readonly<
  Pick<AutoMovieArchetypeFireTorch.IParams, "length" | "diameter" | "headDiameter" | "mass">
> = {
  length: 0.508,
  diameter: 0.035,
  headDiameter: 0.065,
  mass: 0.235,
};
