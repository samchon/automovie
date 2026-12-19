import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { GOAL_FIBA_SOURCE } from "./GOAL_FIBA_SOURCE";
import { GOAL_FIH_SOURCE } from "./GOAL_FIH_SOURCE";
import { GOAL_FIVB_SOURCE } from "./GOAL_FIVB_SOURCE";
import { GOAL_IFAB_SOURCE } from "./GOAL_IFAB_SOURCE";
import { GOAL_IHF_SOURCE } from "./GOAL_IHF_SOURCE";
import { GOAL_IIHF_SOURCE } from "./GOAL_IIHF_SOURCE";
import { GOAL_ITF_SOURCE } from "./GOAL_ITF_SOURCE";
import { GOAL_SIXES_SOURCE } from "./GOAL_SIXES_SOURCE";

/**
 * The band of each free dimension of `AutoMovieArchetypeGoal`, by kind.
 */
export const GOAL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeGoal.Kind,
    Readonly<
      Partial<Record<AutoMovieArchetypeGoal.Dimension, IAutoMovieModelBand>>
    >
  >
> = {
  footballGoal: {
    width: AutoMovieArchetypeBand.metres(7.32, 7.32, GOAL_IFAB_SOURCE),
    height: AutoMovieArchetypeBand.metres(2.44, 2.44, GOAL_IFAB_SOURCE),
    bar: AutoMovieArchetypeBand.metres(
      0.12,
      0.12,
      `${GOAL_IFAB_SOURCE}; the model takes the limit`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      100,
      200,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  fieldHockeyGoal: {
    width: AutoMovieArchetypeBand.metres(3.66, 3.66, GOAL_FIH_SOURCE),
    height: AutoMovieArchetypeBand.metres(2.14, 2.14, GOAL_FIH_SOURCE),
    bar: AutoMovieArchetypeBand.metres(0.05, 0.05, GOAL_FIH_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      50,
      100,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  iceHockeyGoal: {
    width: AutoMovieArchetypeBand.metres(1.83, 1.83, GOAL_IIHF_SOURCE),
    height: AutoMovieArchetypeBand.metres(1.22, 1.22, GOAL_IIHF_SOURCE),
    bar: AutoMovieArchetypeBand.metres(
      0.05,
      0.05,
      "Coarse pipe diameter for the visual frame",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      30,
      60,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  lacrosseGoal: {
    width: AutoMovieArchetypeBand.metres(1.83, 1.83, GOAL_SIXES_SOURCE),
    height: AutoMovieArchetypeBand.metres(1.83, 1.83, GOAL_SIXES_SOURCE),
    bar: AutoMovieArchetypeBand.metres(0.05, 0.05, GOAL_SIXES_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      20,
      50,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  handballGoal: {
    width: AutoMovieArchetypeBand.metres(3, 3, GOAL_IHF_SOURCE),
    height: AutoMovieArchetypeBand.metres(2, 2, GOAL_IHF_SOURCE),
    bar: AutoMovieArchetypeBand.metres(0.08, 0.08, GOAL_IHF_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      30,
      70,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  basketballHoop: {
    width: AutoMovieArchetypeBand.metres(
      1.8,
      1.8,
      `${GOAL_FIBA_SOURCE}: the backboard`,
    ),
    board: AutoMovieArchetypeBand.metres(
      1.05,
      1.05,
      `${GOAL_FIBA_SOURCE}: the backboard`,
    ),
    thickness: AutoMovieArchetypeBand.metres(0.0118, 0.0135, GOAL_FIBA_SOURCE),
    height: AutoMovieArchetypeBand.metres(
      3.05,
      3.05,
      `${GOAL_FIBA_SOURCE}: the ring's top`,
    ),
    ring: AutoMovieArchetypeBand.metres(
      0.45,
      0.459,
      `${GOAL_FIBA_SOURCE}: inside diameter`,
    ),
    bar: AutoMovieArchetypeBand.metres(
      0.016,
      0.02,
      `${GOAL_FIBA_SOURCE}: the ring's metal`,
    ),
    offset: AutoMovieArchetypeBand.metres(0.151, 0.151, GOAL_FIBA_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      40,
      80,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  volleyballNet: {
    width: AutoMovieArchetypeBand.metres(
      9.5,
      10,
      `${GOAL_FIVB_SOURCE}: the net's length; the side bands 9 m apart, as 9.50 m less two 25 cm or 10 m less two 50 cm`,
    ),
    board: AutoMovieArchetypeBand.metres(
      1,
      1,
      `${GOAL_FIVB_SOURCE}: the net's width`,
    ),
    offset: AutoMovieArchetypeBand.metres(
      0.5,
      1,
      `${GOAL_FIVB_SOURCE}: posts outside the side lines`,
    ),
    post: AutoMovieArchetypeBand.metres(2.55, 2.55, GOAL_FIVB_SOURCE),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      40,
      80,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  tennisNet: {
    width: AutoMovieArchetypeBand.metres(
      10.97,
      10.97,
      `${GOAL_ITF_SOURCE}: the doubles court`,
    ),
    height: AutoMovieArchetypeBand.metres(
      0.914,
      0.914,
      `${GOAL_ITF_SOURCE}: at the centre`,
    ),
    post: AutoMovieArchetypeBand.metres(
      1.07,
      1.07,
      `${GOAL_ITF_SOURCE}: at the posts`,
    ),
    offset: AutoMovieArchetypeBand.metres(0.914, 0.914, GOAL_ITF_SOURCE),
    bar: AutoMovieArchetypeBand.metres(
      0.15,
      0.15,
      `${GOAL_ITF_SOURCE}: the post; the model takes the limit`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      30,
      60,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
