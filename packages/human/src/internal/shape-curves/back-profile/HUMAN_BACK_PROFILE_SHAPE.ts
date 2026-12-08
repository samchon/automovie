import type {
  AutoMovieHumanSexPair,
  IAutoMovieHumanBackProfile,
} from "@automovie/interface";

/** Women and men, Ohlendorf et al. 2023, 21 to 60 years (means). */
export const HUMAN_BACK_PROFILE_SHAPE: AutoMovieHumanSexPair<IAutoMovieHumanBackProfile.IShape> =
  [
    {
      kyphosis: 56.28,
      lordosis: 49.02,
      thoracicBending: 13.9,
      trunkLength: 453.51,
      stature: 1670,
    },
    {
      kyphosis: 51.29,
      lordosis: 31.96,
      thoracicBending: 16.23,
      trunkLength: 488.76,
      stature: 1800,
    },
  ];
