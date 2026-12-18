import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { IDeclareQuadrupedBodyProps } from "../quadruped-anatomy/IDeclareQuadrupedBodyProps";

/** What one piece of tack adds to an equid's declaration. */
export interface IEquineTackForm
  extends
    Partial<
      Pick<
        IAutoMovieModelDeclaration<AutoMovieArchetypeEquine.Affordance>,
        "parts" | "connections" | "joints" | "sites" | "lines"
      >
    >,
    Pick<IDeclareQuadrupedBodyProps, "carried"> {}
