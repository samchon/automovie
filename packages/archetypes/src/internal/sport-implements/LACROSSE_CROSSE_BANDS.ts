import type {
  IAutoMovieModelBand,
  IAutoMovieModelSource,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeLacrosseCrosse } from "../../models/sport/equipment/AutoMovieArchetypeLacrosseCrosse";

/**
 * World Lacrosse Sixes stick lengths and head opening.
 */
const STICK_SIXES_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "World Lacrosse Sixes Rules 2026–28, §2.2.1",
  address: "https://worldlacrosse.sport/wp-content/uploads/2026/05/26-28-Sixes-Rule-Book_v2_0526.pdf",
};

/** The size of a lacrosse crosse that its rule gives as a range. */
export const LACROSSE_CROSSE_BANDS: Readonly<
  Partial<Record<AutoMovieArchetypeLacrosseCrosse.Dimension, IAutoMovieModelBand>>
> = {
  length: AutoMovieArchetypeBand.metres(0.9, 1.1, STICK_SIXES_SOURCE),
};
