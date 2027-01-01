import type { AutoMovieArchetypeTorch } from "../../../../templates/props/AutoMovieArchetypeTorch";

export const TORCH_REFERENCE: Readonly<
  Pick<AutoMovieArchetypeTorch.IParams, "headLength" | "switchOffset" | "switchTravel">
> = {
  headLength: 0.04,
  switchOffset: 0.02,
  switchTravel: 0.002,
};
