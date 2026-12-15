import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeStageBladeProp } from "../../props/equipment/AutoMovieArchetypeStageBladeProp";
import type { IStageBladeConstructionProfile } from "./IStageBladeConstructionProfile";

/**
 * The builder and measurements of the chosen display prop.
 */
export type StageBladeConstructionDecorate = (
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeStageBladeProp.Affordance,
    AutoMovieArchetypeStageBladeProp.Dimension
  >,
  profile: IStageBladeConstructionProfile,
) => void;
