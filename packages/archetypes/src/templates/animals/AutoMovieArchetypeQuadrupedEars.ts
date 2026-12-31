import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMovieVector3 } from "@automovie/interface";

import type { PartMeasure } from "../../internal/templates/fauna/animal-parts/PartMeasure";
import { declareQuadrupedEarsPart } from "../../internal/templates/fauna/animal-parts/declareQuadrupedEarsPart";

/**
 * Two flat ears rooted in a four-legged animal's head.
 *
 * A published ear length and breadth give each plate its length and width. Its
 * thickness and direction are estimates, not measured ear anatomy.
 */
export namespace AutoMovieArchetypeQuadrupedEars {
  /** One ear plate, its sizes over the height at the withers. */
  export interface IProfile {
    /**
     * Length from base to tip.
     *
     * @exclusiveMinimum 0
     */
    length: IAutoMovieModelDeclaration.IExpression<never>;

    /**
     * Breadth.
     *
     * @exclusiveMinimum 0
     */
    width: IAutoMovieModelDeclaration.IExpression<never>;

    /**
     * Thickness.
     *
     * @exclusiveMinimum 0
     */
    plateThickness: IAutoMovieModelDeclaration.IExpression<never>;

    /**
     * Authored direction of the left ear at rest, of any nonzero length, in the
     * model's axes; the right one mirrors X.
     */
    direction: IAutoMovieVector3;
  }

  /** Parameters for the pure declarative paired quadruped ears part template. */
  export interface IPartParams {
    readonly length?: PartMeasure;
    readonly width?: PartMeasure;
    readonly plateThickness?: PartMeasure;
    readonly spacing?: PartMeasure;
    /** Combined ear mass in kilograms, 0.15 when omitted. */
    readonly massKg?: PartMeasure;
    readonly material?: string;
  }

  /** Declare a pure composable paired quadruped ears assembly with left/right hinges and mirror symmetry. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareQuadrupedEarsPart(params);
  }
}
