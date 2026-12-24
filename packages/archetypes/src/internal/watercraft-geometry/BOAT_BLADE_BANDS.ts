import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";

const SOURCE: string =
  "Fyne Boat Kits' standard oar, a blade of 600 by 115 mm (https://fyneboatkits.co.uk/accessories/oars/oars-standard)";

/** The blade of an oar that one rower pulls beside another. */
export const BOAT_BLADE_BANDS: Readonly<
  Record<"bladeLength" | "bladeWidth", IAutoMovieModelBand>
> = {
  bladeLength: AutoMovieArchetypeBand.metres(0.6, 0.6, SOURCE),
  bladeWidth: AutoMovieArchetypeBand.metres(0.115, 0.115, SOURCE),
};
