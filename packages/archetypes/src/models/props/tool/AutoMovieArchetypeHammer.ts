import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { HAMMER_COLORS } from "../../../internal/hand-tool-geometry/HAMMER_COLORS";
import { HAND_TOOL_DRAW_UNITS } from "../../../internal/hand-tool-geometry/HAND_TOOL_DRAW_UNITS";
import type { HandToolDrawDimension } from "../../../internal/hand-tool-geometry/HandToolDrawDimension";
import type { IHandToolDrawParams } from "../../../internal/hand-tool-geometry/IHandToolDrawParams";
import { createHammerArchetype } from "../../../internal/hand-tool-geometry/createHammerArchetype";
import { declareHammerPart } from "../../../internal/tool-parts/declareHammerPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs an upright hammer with a butt grip and transverse face. */
export namespace AutoMovieArchetypeHammer {
  /**
   * Build a hammer with its shaft along model `+Y`.
   * Use `detail: "high"` to ease the head corners and taper the shaft above the grip.
   *
   * The power `grip` is near the butt and faces `-Z`. The head's working face
   * lies at its positive-Z end, and behind it a split claw, a ball or, on a
   * `plain` block, nothing.
   *
   * @param params Source location and measured inputs for this specimen.
   * @param seed Select omitted catalogue values where available.
   * @returns A model declaration with the working face and grip.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHammer.Affordance,
    HandToolDrawDimension
  > {
    return createHammerArchetype(params, seed);
  }

  /** Power `grip` near the shaft butt and positive-Z head `face`. */
  export type Affordance = "face" | "grip";

  /** The dimensions a hammer reads, metres and kilograms. */
  export type Dimension =
    | "headMass"
    | "headHeight"
    | "headWidth"
    | "headSpan"
    | "peenLength"
    | "neckDiameter"
    | "clawGap"
    | "clawThickness"
    | "clawDrop"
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
   * - `head`: the head with its claw or ball.
   * - `handle`: the handle.
   */
  export type Colored = "head" | "handle";

  /** The authored colors of a hammer whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = HAMMER_COLORS;

  /** The scene id, the dimensions to fix, the forms and the colors. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Omit<Extract<IHandToolDrawParams, { kind: "hammer" }>, "kind"> & {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  };

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured hammer.
   */
  export const REFERENCE: Readonly<
    Record<"length" | "gripDiameter" | "mass" | "headMass", number>
  > = {
    length: 0.3302,
    gripDiameter: 0.035,
    mass: 0.675,
    headMass: 0.448,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Peen, sizes, handle and masses of a hammer. Absent sizes are those of {@link REFERENCE} or estimates. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass" | "headMass">, PartMeasure>>
    > {
    /** What lies behind the striking block; a split claw when absent. */
    readonly peen?: "claw" | "ball" | "plain";

    /**
     * Mass of the head by itself, kilograms. When absent, the reference head has that of
     * {@link REFERENCE} and any other one weighs by its steel.
     */
    readonly headMass?: number;

    /**
     * A handle in place of its own. Its port `base` meets the underside of the head with
     * `+Y` down to the butt, and it has the site `grip`.
     */
    readonly handle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole hammer, kilograms. When absent, the reference hammer has that of
     * {@link REFERENCE} and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a hammer standing on its butt with the striking face toward `+Z`.
   *
   * Its port `base` is at the origin. It has the sites `face` and `grip`, as
   * {@link Affordance} describes them.
   *
   * @param params What differs from the reference hammer.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHammerPart(params, REFERENCE);
  }
}
