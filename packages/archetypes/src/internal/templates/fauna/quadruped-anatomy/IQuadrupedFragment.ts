import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";

/** What a four-legged animal carries beside its body: horns, a hump or tack. */
export interface IQuadrupedFragment<Id extends string = string>
  extends
    Pick<IAutoMovieModelDeclaration<Id>, "parts" | "connections" | "fits" | "sites" | "groups">,
    Pick<IDeclareQuadrupedBodyProps, "carried"> {}
