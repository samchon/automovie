import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { IDeclareQuadrupedBodyProps } from "../quadruped-anatomy/IDeclareQuadrupedBodyProps";

/** What one piece of tack adds to an animal's declaration. */
export interface ITackForm<
  Id extends string = AutoMovieArchetypeEquid.TackAffordance,
>
  extends
    Partial<
      Pick<
        IAutoMovieModelDeclaration<Id>,
        "parts" | "connections" | "fits" | "joints" | "sites" | "lines"
      >
    >,
    Pick<IDeclareQuadrupedBodyProps, "carried"> {
  /** What ties those of its joints that go with another one. */
  couplings?: readonly IAutoMovieModelCoupling[];

  /** The sizes that the draw records, each with the range it may have. */
  measures?: Readonly<
    Record<string, { readonly value: number; readonly limit: IAutoMovieModelLimit }>
  >;
}

export namespace ITackForm {
  /** A fitting or size whose measures the compiler binds in the wearer's draw. */
  export type Bound<T> = IAutoMovieModelDeclaration.IBind<T, string>;
}
