import type { AutoMovieArchetypeGarmentStorage } from "../../models/furniture/AutoMovieArchetypeGarmentStorage";

/** The build of a clothes hanger. All of it is authored: none was measured. */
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
    flat: { across: 0.45, up: 0.55 },
  };
