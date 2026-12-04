import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeStageBladeProp } from "../../../props/AutoMovieArchetypeStageBladeProp";

import type { IProfile } from "./IProfile";

/**
 * The builder and measurements of the chosen display prop.
 */
export type Decorate = (
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeStageBladeProp.Affordance,
    AutoMovieArchetypeStageBladeProp.Dimension
  >,
  profile: IProfile,
) => void;
