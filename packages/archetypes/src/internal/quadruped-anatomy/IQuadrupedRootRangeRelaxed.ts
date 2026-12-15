import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IQuadrupedRootRangeConstraint } from "./IQuadrupedRootRangeConstraint";
import type { IQuadrupedRootRangeRange } from "./IQuadrupedRootRangeRange";

/** The relaxed interval and the constraints it was found with. */
export interface IQuadrupedRootRangeRelaxed {
  /** The common root interval. */
  range: IQuadrupedRootRangeRange;
  /** Each limb's constraint, its fold possibly lowered. */
  constraints: Readonly<
    Record<AutoMovieArchetypeQuadrupedBody.Limb, IQuadrupedRootRangeConstraint>
  >;
}
