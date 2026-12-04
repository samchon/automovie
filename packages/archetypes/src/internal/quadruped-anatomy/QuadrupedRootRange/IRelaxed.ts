import { AutoMovieArchetypeQuadrupedBody } from "../../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IRange } from "./IRange";
import type { IConstraint } from "./IConstraint";

/** The relaxed interval and the constraints it was found with. */
export interface IRelaxed {
  /** The common root interval. */
  range: IRange;
  /** Each limb's constraint, its fold possibly lowered. */
  constraints: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IConstraint>
  >;
}
