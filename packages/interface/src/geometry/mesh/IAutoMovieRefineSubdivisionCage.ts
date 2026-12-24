import type { IAutoMovieSubdivisionCage } from "./IAutoMovieSubdivisionCage";
import type { IAutoMovieSubdivisionStencilTable } from "./IAutoMovieSubdivisionStencilTable";

/**
 * Compile a fixed-topology multi-level Catmull-Clark stencil table once.
 *
 * Rules follow Catmull and Clark (1978), DeRose, Kass and Truong (1998) for
 * semi-sharp creases, and Pixar OpenSubdiv `Sdc::Crease`
 * (`opensubdiv/sdc/crease.h`) and `Far::StencilTableFactory::Create`
 * (`opensubdiv/far/stencilTableFactory.cpp`) for sharpness decay and sparse
 * stencil accumulation. Limit positions use the Catmull-Clark limit masks of
 * `readSubdivisionRingLimit` (Halstead, Kass and DeRose 1993), including
 * boundary B-spline and semi-sharp crease rings.
 */
export namespace IAutoMovieRefineSubdivisionCage {
  /** Cage, refinement depth and optional semantic loop names. */
  export interface IProps {
    /** Admitted control cage, only read. */
    readonly cage: IAutoMovieSubdivisionCage;

    /**
     * Number of uniform refinement steps, a whole number of at least 1. Each
     * step quadruples the quads and the rows of the table.
     *
     * @minimum 1
     * @multipleOf 1
     */
    readonly levels: number;

    /**
     * Whether evaluated positions are Catmull-Clark limit positions; omitted
     * means true. False returns final refined control positions.
     */
    readonly projectToLimit?: boolean;

    /**
     * Named ordered cage loops, each a closed sequence of cage vertex indices
     * whose consecutive pairs are cage edges.
     */
    readonly semanticCageLoops?: Readonly<Record<string, readonly number[]>>;

    /**
     * Named groups of cage face indices, propagated to the refined quad index
     * list of each tag.
     */
    readonly semanticCageFaces?: Readonly<Record<string, readonly number[]>>;
  }

  /** Resulting table and its refined topology. */
  export type IResult = IAutoMovieSubdivisionStencilTable;
}
