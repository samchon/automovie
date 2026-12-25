import type {
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { noted } from "../authored-measures/noted";

/**
 * Inside dimensions and approximate pipe diameter for Sixes.
 */
const GOAL_SIXES_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Lacrosse Sixes Rule Book 2026–28, §1.2.1",
  address: "https://worldlacrosse.sport/wp-content/uploads/2026/05/26-28-Sixes-Rule-Book_v2_0526.pdf",
};

/**
 * Inside dimensions of the ice hockey goal mouth.
 */
const GOAL_IIHF_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "IIHF Rule Book 2026–27, §2.1",
  address: "https://test.rulebook.iihf.com/documents/rule-book-2026-27/2",
};

/**
 * Indoor handball aperture and bar section.
 */
const GOAL_IHF_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "IHF Rules of the Game for Indoor Handball, 1:2",
  address: "https://www.ihf.info/sites/default/files/2025-07/09A%20-%20Rules%20of%20the%20Game_Indoor%20Handball_E.pdf",
};

/**
 * The football goal read.
 */
const GOAL_IFAB_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "IFAB Laws of the Game, Law 1.10",
  address: "https://www.theifab.com/laws/latest/the-field-of-play/",
  reads: "7.32 m between the inside of the posts, 2.44 m from the crossbar's lower edge to the ground, posts and crossbar of the same width and depth, at most 12 cm",
};

/**
 * Field hockey goal dimensions and minimum depth of the posts.
 */
const GOAL_FIH_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "FIH Rules of Hockey 2026, Field and Equipment Specification 1.5",
  address: "https://www.fih.hockey/static-assets/pdf/fih-Rules-of-hockey-2026-final.pdf",
};

/** The mouth and the bars that each sport's rules give its goal. */
export const FIELD_GOAL_BANDS: Readonly<
  Record<
    AutoMovieArchetypeFieldGoal.Kind,
    Readonly<Partial<Record<AutoMovieArchetypeFieldGoal.Dimension, IAutoMovieModelValue>>>
  >
> = {
  footballGoal: {
    width: AutoMovieArchetypeBand.value("m", 7.32, GOAL_IFAB_SOURCE),
    height: AutoMovieArchetypeBand.value("m", 2.44, GOAL_IFAB_SOURCE),
    bar: AutoMovieArchetypeBand.value(
      "m",
      0.12,
      noted(GOAL_IFAB_SOURCE, "the model takes the limit"),
    ),
  },
  fieldHockeyGoal: {
    width: AutoMovieArchetypeBand.value("m", 3.66, GOAL_FIH_SOURCE),
    height: AutoMovieArchetypeBand.value("m", 2.14, GOAL_FIH_SOURCE),
    bar: AutoMovieArchetypeBand.value("m", 0.05, GOAL_FIH_SOURCE),
  },
  iceHockeyGoal: {
    width: AutoMovieArchetypeBand.value("m", 1.83, GOAL_IIHF_SOURCE),
    height: AutoMovieArchetypeBand.value("m", 1.22, GOAL_IIHF_SOURCE),
  },
  lacrosseGoal: {
    width: AutoMovieArchetypeBand.value("m", 1.83, GOAL_SIXES_SOURCE),
    height: AutoMovieArchetypeBand.value("m", 1.83, GOAL_SIXES_SOURCE),
    bar: AutoMovieArchetypeBand.value("m", 0.05, GOAL_SIXES_SOURCE),
  },
  handballGoal: {
    width: AutoMovieArchetypeBand.value("m", 3, GOAL_IHF_SOURCE),
    height: AutoMovieArchetypeBand.value("m", 2, GOAL_IHF_SOURCE),
    bar: AutoMovieArchetypeBand.value("m", 0.08, GOAL_IHF_SOURCE),
  },
};
