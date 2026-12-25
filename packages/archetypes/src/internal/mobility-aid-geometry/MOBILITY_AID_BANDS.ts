import type {
  IAutoMovieModelBand,
  IAutoMovieModelValue,
} from "@automovie/interface";

import type { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";
import { CANE_BANDS } from "./CANE_BANDS";
import { INFUSION_STAND_BANDS } from "./INFUSION_STAND_BANDS";
import { WALKER_BANDS } from "./WALKER_BANDS";

/** The band of each free dimension, by kind. */
export const MOBILITY_AID_BANDS: Readonly<
  Record<
    AutoMovieArchetypeMobilityAid.Kind,
    Readonly<
      Partial<
        Record<
          AutoMovieArchetypeMobilityAid.Dimension,
          IAutoMovieModelBand | IAutoMovieModelValue
        >
      >
    >
  >
> = {
  cane: CANE_BANDS,
  walker: WALKER_BANDS,
  infusionStand: INFUSION_STAND_BANDS,
};
