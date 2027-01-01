import type { AutoMovieArchetypeFaceMask } from "../../../../templates/props/AutoMovieArchetypeFaceMask";

export const FACE_MASK_REFERENCE: Readonly<
  Record<AutoMovieArchetypeFaceMask.Kind, Readonly<Record<AutoMovieArchetypeFaceMask.AuthoredDimension, number>>>
> = {
  pleatedSurgical: {
    width: 0.175,
    height: 0.095,
    depth: 0.03,
    thickness: 0.001,
    loopReach: 0.06,
    mass: 0.004,
  },
  cloth: {
    width: 0.19,
    height: 0.13,
    depth: 0.05,
    thickness: 0.002,
    loopReach: 0.06,
    mass: 0.012,
  },
  respirator: {
    width: 0.13,
    height: 0.14,
    depth: 0.055,
    thickness: 0.002,
    loopReach: 0.08,
    mass: 0.009,
  },
};
