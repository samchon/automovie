import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";

/**
 * Clear aisle width across the offered seat models, using the brochure's metric
 * figures.
 */
export const TRANSIT_BUS_AISLE_BAND: IAutoMovieArchetypeBand = AutoMovieArchetypeBand.metres(
  0.559,
  0.61,
  "New Flyer Xcelsior brochure, p. 3, 40-foot Aisle Width (varies with seat model): https://www.newflyer.com/site-content/uploads/2025/12/New-Flyer-Xcelsior-Brochure.pdf",
);
