import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FOLDING_KNIFE_COLORS } from "../../../internal/hand-tool-geometry/FOLDING_KNIFE_COLORS";
import { FOLDING_KNIFE_DRESS } from "../../../internal/hand-tool-geometry/FOLDING_KNIFE_DRESS";
import { FOLDING_KNIFE_SHAPE } from "../../../internal/hand-tool-geometry/FOLDING_KNIFE_SHAPE";
import { createFoldingKnifeArchetype } from "../../../internal/hand-tool-geometry/createFoldingKnifeArchetype";
import { detailFoldingKnife } from "../../../internal/hand-tool-geometry/detailFoldingKnife";
import { declareFoldingKnifePart } from "../../../internal/tool-parts/declareFoldingKnifePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a folding knife whose blade locks open. */
export namespace AutoMovieArchetypeFoldingKnife {
  /**
   * A folding knife whose blade swings from inside its handle to open and locks
   * there.
   *
   * The handle runs along `+Z` from its butt at the origin to the pivot near its
   * far end, the slot between its two scales open up (`+Y`) and its back below.
   * The blade turns about the pivot's `+X` on the `blade` hinge, from folded into
   * the slot at 0, its edge inside and its spine up, over the top to open and
   * locked at 180 degrees, pointing along `+Z` with its edge up. The lock holds it
   * there until the channel `lockRelease` is raised above 0. `grip` is the
   * handle, its back in the palm from below; `stud` is the thumb stud through
   * the blade's spine that opens it; `tip` the blade's tip.
   *
   * @param params The optional scene id and the author's own sizes.
   * @returns The admitted knife, or findings about it.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeFoldingKnife.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFoldingKnife.Affordance,
    AutoMovieArchetypeFoldingKnife.Dimension
  > {
    const model = createFoldingKnifeArchetype(params);
    return dressModel(model, detail, FOLDING_KNIFE_DRESS, () =>
      detailFoldingKnife(params.shape),
    );
  }

  /**
   * The affordance ids. The handle runs along `+Z` from its butt at the origin
   * to the pivot near its far end, its slot up `+Y`:
   *
   * - `blade`: the blade's hinge at the pivot, `setback` short of the handle's end,
   *   its `+Y` axis along `X`. The blade turns from folded in the handle's slot
   *   at 0 to open and locked along `+Z` at its full 180 degree travel.
   * - `grip`: the handle's underside at its middle, a handle one hand holds in a
   *   power grip across the handle's `width`, taken from below with `+Y`
   *   down and `+X` along `+Z`; the grasp exists at one turn only.
   * - `stud`: the thumb stud on the blade's spine near the pivot, a button the
   *   thumb pushes to open the blade, an unrotated frame that rides `blade`.
   * - `tip`: the blade's tip, an unrotated socket that rides `blade`, so it
   *   lies the `blade`'s length beyond the pivot once the blade is open.
   */
  export type Affordance = "blade" | "grip" | "stud" | "tip";

  /** The knife's sizes, as {@link ISize} and {@link IDetail} state them. */
  export type Dimension = keyof ISize | keyof IDetail;

  /**
   * The parts that have a color of their own:
   *
   * - `blade`: the blade.
   * - `pivot`: the pivot's pin and the stud.
   * - `handle`: the two scales and the spacer.
   */
  export type Colored = "blade" | "pivot" | "handle";

  /** The authored colors of a folding knife whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = FOLDING_KNIFE_COLORS;

  /**
   * Source location, optional scene id and the author's own sizes; an estimated
   * three-inch pocket knife's where a size is left out.
   */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<ISize>,
      Partial<IDetail> {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `foldingKnife` when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What differs of the blade's outline from {@link SHAPE}. */
    readonly shape?: Readonly<Partial<IShape>>;
  }

  /**
   * The blade's outline toward its point. Heights are shares of half the blade's
   * width, from its middle line.
   */
  export interface IShape {
    /** Where spine and edge bend toward the tip, as a share of `pointLength`. */
    shoulder: number;

    /** The spine over the middle line at that shoulder. */
    spine: number;

    /** The edge under the middle line at that shoulder. */
    edge: number;

    /** The tip over the middle line; below it when negative. */
    tip: number;

    /** Half the height of the tip's end. */
    blunt: number;

    /** The run from the ricasso over which the edge is ground, as a share of it. */
    grind: number;
  }

  /** The estimated outline of a blade whose author states none. */
  export const SHAPE: Readonly<IShape> = FOLDING_KNIFE_SHAPE;

  /** The knife's size, metres and kilograms. */
  export interface ISize {
    /** The blade's length from the pivot to the point, metres. */
    blade: number;

    /** The handle's length from butt to bolster along `Z`, metres. */
    handle: number;

    /** The handle's depth from its back to its slot along `Y`, metres. */
    width: number;

    /** The handle's thickness along `X`, metres. */
    thickness: number;

    /** The blade's thickness at its spine, metres. */
    bladeThickness: number;

    /** The pivot's distance from the handle's far end, metres. */
    setback: number;

    /** The thumb stud's distance from the pivot along the blade, metres. */
    stud: number;

    /** The thumb stud's radius, metres. */
    studRadius: number;

    /** The knife's mass, kilograms. */
    mass: number;
  }

  /** Sizes, metres, that follow the others by an estimated share where absent. */
  export interface IDetail {
    /** The blade from its spine to its edge; 0.7 of the handle's width. */
    bladeWidth: number;

    /** The slot between the scales; 1.2 of the blade's thickness. */
    slot: number;

    /** The pivot pin's radius; 0.1 of the handle's width. */
    pinRadius: number;

    /** How high the spacer stands at the handle's back; 0.12 of its width. */
    spacerHeight: number;

    /** The ground edge's thickness; 0.04 of the blade's. */
    edgeThickness: number;

    /** The unground run of the blade beside the pivot; 0.12 of its length. */
    ricasso: number;

    /** The run over which spine and edge close to the point; 0.35 of the blade. */
    pointLength: number;

    /** How far the stud stands out of the handle's side; 0.15 of its thickness. */
    studStand: number;
  }

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Sizes, outline, scales and mass of a folding knife. A size left out is that of an
   * estimated three-inch pocket knife or the share that {@link IDetail} names. The size
   * `handle` is the handle's length.
   */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What differs of the blade's outline from {@link SHAPE}. */
    readonly shape?: Readonly<Partial<IShape>>;

    /**
     * Scales with their spacer, in place of its own. Their port `base` meets the pivot's axis
     * with `+Y` back to the butt, and they have the site `grip`.
     */
    readonly scales?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the whole knife, kilograms. When absent, the estimated knife has an estimated
     * mass and any other one weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a folding knife along `+Z` from its butt, the shut blade in the slot that opens
   * up `+Y`.
   *
   * Its port `base` is at the origin. It has the sites `grip` and `tip` and the control
   * `blade`, as {@link Affordance} describes them. The control `stud` presses the thumb stud
   * down, with the site `studPush` on its top. The control `lockRelease` above 0 frees the
   * open blade.
   *
   * @param params What differs from the estimated knife.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFoldingKnifePart(params, SHAPE);
  }
}
