import type { IAutoMovieModelDimensions } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/** A four-legged animal that is not an equid, with what it carries. */
export interface IDeclareQuadrupedAnimalProps<Id extends string> extends Pick<
  IDeclareQuadrupedBodyProps,
  "body" | "foot" | "ears"
> {
  /** The model's id. */
  id: string | undefined;

  /** The model's readable name. */
  name: string;

  /** The decided dimensions; `mass` is absent where the author states it. */
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeQuadrupedBody.Dimension,
    object
  >;

  /** The author's mass with everything the animal carries, kilograms. */
  mass: number | undefined;

  /** What the animal carries beside its body. */
  fragments: readonly IQuadrupedFragment<Id>[];
}
