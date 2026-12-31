import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../../primitives/assembly/AutoMovieArchetypeDraw";

/**
 * Clear aisle width across the offered seat models, using the brochure's metric
 * figures.
 */
export const TRANSIT_BUS_AISLE_BAND: IAutoMovieModelBand = AutoMovieArchetypeDraw.band("m", 
  0.559,
  0.61,
  {
    type: "web",
    title: "New Flyer Xcelsior brochure, p. 3, 40-foot Aisle Width (varies with seat model)",
    address: "https://www.newflyer.com/site-content/uploads/2025/12/New-Flyer-Xcelsior-Brochure.pdf",
  },
);
