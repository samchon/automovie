import type { AutoMovieArchetypeFieldGoal } from "../../../templates/sport/field/AutoMovieArchetypeFieldGoal";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { FIELD_GOAL_GOAL_IFAB_SOURCE } from "./FIELD_GOAL_GOAL_IFAB_SOURCE";
import { FIELD_GOAL_GOAL_FIH_SOURCE } from "./FIELD_GOAL_GOAL_FIH_SOURCE";
import { FIELD_GOAL_GOAL_IIHF_SOURCE } from "./FIELD_GOAL_GOAL_IIHF_SOURCE";
import { FIELD_GOAL_GOAL_SIXES_SOURCE } from "./FIELD_GOAL_GOAL_SIXES_SOURCE";
import { FIELD_GOAL_GOAL_IHF_SOURCE } from "./FIELD_GOAL_GOAL_IHF_SOURCE";

export const FIELD_GOAL_BANDS: Readonly<Record<AutoMovieArchetypeFieldGoal.Kind, Readonly<Partial<Record<AutoMovieArchetypeFieldGoal.Dimension, IAutoMovieModelValue>>>>> = {
  footballGoal: {
    width: AutoMovieArchetypeDraw.value("m", 7.32, FIELD_GOAL_GOAL_IFAB_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 2.44, FIELD_GOAL_GOAL_IFAB_SOURCE),
    bar: AutoMovieArchetypeDraw.value("m", 0.12, { ...FIELD_GOAL_GOAL_IFAB_SOURCE, reads: `${FIELD_GOAL_GOAL_IFAB_SOURCE.reads}; the model takes the limit` }),
  },
  fieldHockeyGoal: {
    width: AutoMovieArchetypeDraw.value("m", 3.66, FIELD_GOAL_GOAL_FIH_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 2.14, FIELD_GOAL_GOAL_FIH_SOURCE),
    bar: AutoMovieArchetypeDraw.value("m", 0.05, FIELD_GOAL_GOAL_FIH_SOURCE),
  },
  iceHockeyGoal: {
    width: AutoMovieArchetypeDraw.value("m", 1.83, FIELD_GOAL_GOAL_IIHF_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 1.22, FIELD_GOAL_GOAL_IIHF_SOURCE),
  },
  lacrosseGoal: {
    width: AutoMovieArchetypeDraw.value("m", 1.83, FIELD_GOAL_GOAL_SIXES_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 1.83, FIELD_GOAL_GOAL_SIXES_SOURCE),
    bar: AutoMovieArchetypeDraw.value("m", 0.05, FIELD_GOAL_GOAL_SIXES_SOURCE),
  },
  handballGoal: {
    width: AutoMovieArchetypeDraw.value("m", 3, FIELD_GOAL_GOAL_IHF_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 2, FIELD_GOAL_GOAL_IHF_SOURCE),
    bar: AutoMovieArchetypeDraw.value("m", 0.08, FIELD_GOAL_GOAL_IHF_SOURCE),
  },
};
