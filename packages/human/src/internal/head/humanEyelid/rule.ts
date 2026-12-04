import type { IAutoMovieHumanEyelid } from "@automovie/interface";

export const rule: IAutoMovieHumanEyelid.IRule = {
  band: 2.5,
  upper: 1.0,
  lower: 0.8,
  offset: 0.25,
  taper: 5,
  merge: 0.3,
  gap: 0.03,
  clearance: 0.5,
};
