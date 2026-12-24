import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { GOAL_FIH_SOURCE } from "../sport-implements/GOAL_FIH_SOURCE";
import { GOAL_IFAB_SOURCE } from "../sport-implements/GOAL_IFAB_SOURCE";
import { GOAL_IHF_SOURCE } from "../sport-implements/GOAL_IHF_SOURCE";
import { GOAL_IIHF_SOURCE } from "../sport-implements/GOAL_IIHF_SOURCE";
import { GOAL_SIXES_SOURCE } from "../sport-implements/GOAL_SIXES_SOURCE";

/** The mouth and the bars that each sport's rules give its goal. */
export const FIELD_GOAL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeFieldGoal.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeFieldGoal.Dimension, IAutoMovieModelBand>>>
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
  },
  fieldHockeyGoal: {
    width: AutoMovieArchetypeBand.metres(3.66, 3.66, GOAL_FIH_SOURCE),
    height: AutoMovieArchetypeBand.metres(2.14, 2.14, GOAL_FIH_SOURCE),
    bar: AutoMovieArchetypeBand.metres(0.05, 0.05, GOAL_FIH_SOURCE),
  },
  iceHockeyGoal: {
    width: AutoMovieArchetypeBand.metres(1.83, 1.83, GOAL_IIHF_SOURCE),
    height: AutoMovieArchetypeBand.metres(1.22, 1.22, GOAL_IIHF_SOURCE),
  },
  lacrosseGoal: {
    width: AutoMovieArchetypeBand.metres(1.83, 1.83, GOAL_SIXES_SOURCE),
    height: AutoMovieArchetypeBand.metres(1.83, 1.83, GOAL_SIXES_SOURCE),
    bar: AutoMovieArchetypeBand.metres(0.05, 0.05, GOAL_SIXES_SOURCE),
  },
  handballGoal: {
    width: AutoMovieArchetypeBand.metres(3, 3, GOAL_IHF_SOURCE),
    height: AutoMovieArchetypeBand.metres(2, 2, GOAL_IHF_SOURCE),
    bar: AutoMovieArchetypeBand.metres(0.08, 0.08, GOAL_IHF_SOURCE),
  },
};
