import type {
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

const SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Fyne Boat Kits' standard oar, a blade of 600 by 115 mm",
  address: "https://fyneboatkits.co.uk/accessories/oars/oars-standard",
};

/** The blade of an oar that one rower pulls beside another. */
export const BOAT_BLADE_BANDS: Readonly<
  Record<"bladeLength" | "bladeWidth", IAutoMovieModelValue>
> = {
  bladeLength: AutoMovieArchetypeBand.value("m", 0.6, SOURCE),
  bladeWidth: AutoMovieArchetypeBand.value("m", 0.115, SOURCE),
};
