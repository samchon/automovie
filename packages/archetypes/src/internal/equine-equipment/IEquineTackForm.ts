import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import type { IDeclareQuadrupedBodyProps } from "../quadruped-anatomy/IDeclareQuadrupedBodyProps";

/** What one piece of tack adds to an animal's declaration. */
export interface IEquineTackForm<
  Id extends string = AutoMovieArchetypeEquine.TackAffordance,
>
  extends
    Partial<
      Pick<
        IAutoMovieModelDeclaration<Id>,
        "parts" | "connections" | "joints" | "sites" | "lines"
      >
    >,
    Pick<IDeclareQuadrupedBodyProps, "carried"> {
  /** The sizes that the draw records, each with the range it may have. */
  measures?: Readonly<
    Record<string, { readonly value: number; readonly limit: IAutoMovieModelLimit }>
  >;
}
