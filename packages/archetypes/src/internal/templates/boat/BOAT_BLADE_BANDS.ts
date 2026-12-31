import type { IAutoMovieModelSource, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";

const BLADE_SOURCE: IAutoMovieModelSource = {
  type: "web",
  title: "Fyne Boat Kits' standard oar, a blade of 600 by 115 mm",
  address: "https://fyneboatkits.co.uk/accessories/oars/oars-standard",
};

export const BOAT_BLADE_BANDS: Readonly<Record<"bladeLength" | "bladeWidth", IAutoMovieModelValue>> = {
  bladeLength: AutoMovieArchetypeDraw.value("m", 0.6, BLADE_SOURCE),
  bladeWidth: AutoMovieArchetypeDraw.value("m", 0.115, BLADE_SOURCE),
};
