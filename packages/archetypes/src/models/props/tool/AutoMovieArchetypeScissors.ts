import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { GROOMING_TOOL_DRESSES } from "../../../internal/handheld-accessories/GROOMING_TOOL_DRESSES";
import { SCISSORS_COLORS } from "../../../internal/handheld-accessories/SCISSORS_COLORS";
import { createScissorsArchetype } from "../../../internal/handheld-accessories/createScissorsArchetype";
import { detailScissors } from "../../../internal/handheld-accessories/detailScissors";
import { declareScissorsPart } from "../../../internal/tool-parts/declareScissorsPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a pair of scissors on one pivot. */
export namespace AutoMovieArchetypeScissors {
  /**
   * A pair of scissors lying flat, its two blades on one pivot.
   *
   * The pivot is at the origin, the blades running along `+Z` and the rings
   * along `-Z`, the flat of the blades in `XZ`. Each half crosses the middle at
   * the pivot, its ring on one side and its blade on the other. The lower half
   * with the finger ring is the prop's own frame, held in the hand; the upper
   * half with the thumb ring turns about the pivot's `+Y` on the `pivot` hinge,
   * from closed at 0 to open at `opening` degrees. Both rings are open for a
   * finger. `fingerRing` is the handle the fingers hold, `thumbRing` the ring
   * the thumb works; `cutEdge` is the fixed blade's edge midway along it, where a
   * cut advances, and `tip` its point.
   *
   * @param params Source location, optional sizes and optional scene id.
   * @returns The scissors declaration.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeScissors.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeScissors.Affordance,
    AutoMovieArchetypeScissors.Dimension
  > {
    const model = createScissorsArchetype(params);
    return dressModel(
      model,
      detail,
      GROOMING_TOOL_DRESSES.scissors,
      detailScissors,
    );
  }

  /**
   * The affordance ids. The scissors lie flat with the pivot at the origin, the
   * blades along `+Z` and the rings along `-Z`:
   *
   * - `pivot`: the hinge at the origin, its `+Y` axis vertical. It turns the
   *   upper half and the thumb ring from closed at 0 to open at `opening`.
   * - `fingerRing`: the fixed lower ring on `+X`, a handle the fingers hold in a
   *   precision grip, `ring` wide inside. Its frame sits at the ring's centre
   *   with `+Y` up and `+X` along `+Z`.
   * - `thumbRing`: the moving upper ring on `-X`, the handle the thumb works,
   *   framed like `fingerRing` and riding `pivot`.
   * - `cutEdge`: the fixed blade's edge midway along it, an unrotated socket where a
   *   cut advances.
   * - `tip`: the fixed blade's point, `blade` along `+Z`, an unrotated socket.
   */
  export type Affordance = "pivot" | "fingerRing" | "thumbRing" | "cutEdge" | "tip";

  /** The dimensions, as `ISize` explains them. */
  export type Dimension = keyof ISize;

  /** What of the scissors has a colour of its own. */
  export type Colored = keyof typeof SCISSORS_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = SCISSORS_COLORS;

  /** Source location, the author's own sizes, colours and scene id. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `scissors` when absent. */
    id?: string;

    /** Sizes in place of those of the estimated household scissors. */
    fixed?: Readonly<Partial<ISize>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The scissors' size, metres, degrees and kilograms. */
  export interface ISize {
    /** The overall length from the rings' end to the tip, metres. */
    length: number;

    /** The blades' length from the pivot to the tip, metres. */
    blade: number;

    /** A half's width at the pivot, metres. */
    bladeWidth: number;

    /** The thickness of one half's steel, metres. */
    thickness: number;

    /** How far the two edges have passed each other when shut, metres. */
    overlap: number;

    /** A finger ring's bore, metres. */
    ring: number;

    /** The width of a ring's rim, metres. */
    bow: number;

    /** The height of a ring's rim, metres; as high as it is wide when absent. */
    bowHeight?: number;

    /** The screw's diameter, metres; half of `bladeWidth` when absent. */
    screw?: number;

    /** The widest opening of the blades, degrees. */
    opening: number;

    /** The scissors' mass, kilograms. */
    mass: number;
  }

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, hand, handles and mass of scissors. Absent sizes are those of household scissors, an estimate. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The hand they are made for; the right one when absent. */
    readonly handedness?: "right" | "left";

    /**
     * What the fingers hold, in place of a ring. Its port `base` meets the end of the lower
     * shank from behind, and it has the site `grip`.
     */
    readonly fingerHandle?: IAutoMoviePart | IAutoMoviePartUse;

    /** What the thumb holds, mounted the same way on the upper shank. */
    readonly thumbHandle?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole scissors, kilograms. When absent, the household scissors have an
     * estimated mass and any other ones weigh by their steel.
     */
    readonly kg?: number;
  }

  /**
   * Declare scissors lying flat and shut with the pivot at the origin and the blades toward
   * `+Z`.
   *
   * Their port `base` is at the pivot. They have the sites `fingerRing`, `thumbRing`,
   * `cutEdge` and `tip` and the control `pivot`, as {@link Affordance} describes them.
   * Left-handed scissors are the mirror image, and `pivot` opens them from 0 as well.
   *
   * @param params What differs from the household scissors.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareScissorsPart(params);
  }
}
