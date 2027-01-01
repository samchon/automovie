import type { AutoMovieArchetypePoolEdge } from "../../../templates/sport/field/AutoMovieArchetypePoolEdge";
import type { IAutoMovieModelBand } from "@automovie/interface";
import type { IAutoMovieModelValue } from "@automovie/interface";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { POOL_EDGE_FR_SOURCE } from "./POOL_EDGE_FR_SOURCE";

export const POOL_EDGE_BANDS: Readonly<Partial<Record<AutoMovieArchetypePoolEdge.Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
  width: AutoMovieArchetypeDraw.value("m", 2.5, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.5: lanes at least 2.5 m wide; the model takes the least" }),
  freeboard: AutoMovieArchetypeDraw.value("m", 0.3, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.4.3 and FR 2.15: the end wall to 0.3 m above the water for the touch panels" }),
  poolDepth: AutoMovieArchetypeDraw.value("m", 1.35, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.3: at least 1.35 m where starting platforms stand; the model takes the least" }),
  ledgeDepth: AutoMovieArchetypeDraw.value("m", 1.2, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.4.2: rest ledges not less than 1.2 m below the water; the model takes the least" }),
  ledgeWidth: AutoMovieArchetypeDraw.band("m", 0.1, 0.15, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.4.2: rest ledges 0.1 to 0.15 m wide" }),
  platformHeight: AutoMovieArchetypeDraw.band("m", 0.5, 0.75, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.7: the platform 0.5 to 0.75 m above the water" }),
  platformSize: AutoMovieArchetypeDraw.value("m", 0.5, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.7: the top at least 0.5 x 0.5 m; the model takes the least" }),
  slope: AutoMovieArchetypeDraw.band("degrees", 0, 10, { ...POOL_EDGE_FR_SOURCE, reads: "FR 2.7: the slope not more than 10 degrees" }),
};
