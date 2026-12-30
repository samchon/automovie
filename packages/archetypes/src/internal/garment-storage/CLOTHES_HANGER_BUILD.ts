import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";

/**
 * The build of a clothes hanger, an estimate. At the sizes of the reference an arm falls 29
 * degrees from its joint to its tip, 13 beside the joint and 40 before the tip. A source gives
 * only the range of the whole, so how the fall is spread is a guess. It changes the outline of
 * the shoulders and where a garment rests on them. `flat` changes only how round the edges look.
 *
 * @reference [US 5480076 A](https://patents.google.com/patent/US5480076): arms that fall by 5
 *   to 30 degrees, 26 by preference.
 */
export const CLOTHES_HANGER_BUILD: AutoMovieArchetypeGarmentStorage.IHangerBuild =
  {
    arm: [
      { out: 0, fall: 0, joint: 1, tip: 0 },
      { out: 0.2, fall: 0.08, joint: 0.86, tip: 0.14 },
      { out: 0.4, fall: 0.24, joint: 0.71, tip: 0.29 },
      { out: 0.6, fall: 0.46, joint: 0.5, tip: 0.5 },
      { out: 0.8, fall: 0.72, joint: 0.29, tip: 0.71 },
      { out: 0.95, fall: 0.94, joint: 0, tip: 1 },
      { out: 1, fall: 1, joint: 0, tip: 0.6 },
    ],
    support: 2,
    flat: { across: 0.45, up: 0.55 },
  };
