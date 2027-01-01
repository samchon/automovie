import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareBeamPart } from "../../internal/primitives/beam/declareBeamPart";
import type { IAutoMovieArchetypeSolid } from "../shapes/IAutoMovieArchetypeSolid";

/** Wind-loaded elastic stems and beams with one tapered solid and wind branch law. */
export namespace AutoMovieArchetypeBeam {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Inputs of one round tapered beam standing along local `+Y`. */
  export interface IInput extends Omit<IAutoMovieArchetypeSolid, "matter"> {
    /** Look and material of the tapered solid. */
    readonly matter: Omit<IAutoMovieArchetypeSolid["matter"], "weight">;
    /** Length along local `+Y`, metres. */
    readonly length: Measure;
    /** Radius at the base, metres. */
    readonly radius: Measure;
    /** Radius at the tip, metres; equal to `radius` when absent. */
    readonly tip?: Measure;
    /** Young's modulus of the stem material, pascals. */
    readonly stiffness: Measure;
    /** Material density, kilograms per cubic metre. */
    readonly density: Measure;
    /** Whole beam mass in kilograms when weighed independently of its wind-load density. */
    readonly massKg?: Measure;
    /** Exposed leaf area carried by the stem, square metres; zero when absent. */
    readonly leaves?: Measure;
    /** Drag coefficient across the stem and its leaves. */
    readonly drag?: Measure;
    /** Damping ratio of its wind swing. */
    readonly damping: Measure;
  }

  /** Declare a tapered elastic stem or beam driven by wind. */
  export function part(input: IInput): IAutoMoviePartLeaf {
    return declareBeamPart(input);
  }
}
