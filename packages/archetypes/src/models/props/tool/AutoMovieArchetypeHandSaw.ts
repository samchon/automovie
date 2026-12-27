import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { HAND_SAW_COLORS } from "../../../internal/hand-tool-geometry/HAND_SAW_COLORS";
import { HAND_TOOL_DRAW_UNITS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_UNITS";
import { HAND_TOOL_DRESSES } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRESSES";
import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import { createHandSawArchetype } from "../../../internal/hand-tool-geometry/createHandSawArchetype";
import { declareHandSawPart } from "../../../internal/tool-parts/declareHandSawPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a hand saw with a heel grip and a full-length edge of teeth. */
export namespace AutoMovieArchetypeHandSaw {
  /**
   * Build a hand saw with its blade running along model `+Y`.
   *
   * The heel `grip` faces `+X`. Its handle axis lies across the line to the
   * teeth. The straight tooth ledge faces `+Z`. Two heel cheeks join the
   * transverse handle to the blade root.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    { detail, ...params }: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHandSaw.Affordance,
    HandToolDrawDimension
  > {
    return dressModel(
      createHandSawArchetype(params, seed),
      detail,
      HAND_TOOL_DRESSES.saw,
    );
  }

  /** Power `grip` across the heel and positive-Z tooth ledge as `face`. */
  export type Affordance = "face" | "grip";

  /** The dimensions a saw reads, metres and kilograms. */
  export type Dimension =
    | "bladeWidth"
    | "blade"
    | "sheet"
    | "toothDepth"
    | "cheekDiameter"
    | "cheekSpacing"
    | "gripDiameter"
    | "gripLength"
    | "length"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAND_TOOL_DRAW_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `blade`: the blade.
   * - `handle`: the grip and its cheeks.
   */
  export type Colored = "blade" | "handle";

  /** The authored colors of a hand saw whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = HAND_SAW_COLORS;

  /** The scene id, the dimensions to fix, the forms and the colors. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Omit<Extract<IHandToolDrawParams, { kind: "saw" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured hand saw.
   */
  export const REFERENCE: Readonly<
    Record<"length" | "blade" | "bladeWidth" | "gripDiameter" | "mass", number>
  > = {
    length: 0.615,
    blade: 0.525,
    bladeWidth: 0.1,
    gripDiameter: 0.035,
    mass: 0.425,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, teeth, handle and mass of a hand saw. Absent sizes are those of {@link REFERENCE} or estimates. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** How many teeth the drawn edge has; an estimated number when absent. */
    readonly teeth?: number;

    /**
     * A handle in place of its own. Its port `base` meets the root of the blade with `+Y`
     * back from it, and it has the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole saw, kilograms. When absent, the reference saw has the mass of
     * {@link REFERENCE} and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a hand saw with its blade up `+Y` from the heel and its teeth toward `+Z`.
   *
   * Its port `base` is at the origin. It has the sites `face` and `grip`, as
   * {@link Affordance} describes them.
   *
   * @param params What differs from the reference saw.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHandSawPart(params, REFERENCE);
  }
}
