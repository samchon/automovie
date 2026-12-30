import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareEaselPart } from "../../../internal/hand-prop-parts/declareEaselPart";
import { EASEL_COLORS } from "../../../internal/handheld-accessories/EASEL_COLORS";
import { EASEL_DRESS } from "../../../internal/handheld-accessories/EASEL_DRESS";
import { createEaselArchetype } from "../../../internal/handheld-accessories/createEaselArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares an easel with a canvas on it. */
export namespace AutoMovieArchetypeEasel {
  /**
   * An easel standing on the floor with a canvas upright on it.
   *
   * The easel stands at the origin, the canvas' painted face toward `-Z`, where
   * the painter stands. `canvas` is that face, its outward normal (`+Y` of the
   * frame) toward `-Z` and its `X` along world `+X`, `width` across and `depth`
   * up, centred at `centre` above the floor. Two legs and a ledge carry it, and
   * the third leg, hinged at the crossbar between their tops, stands behind:
   * `fold` turns it in against them for carrying.
   *
   * Use `detail: "high"` to show the planed bars, the groove of the ledge and the open
   * back of the canvas on its stretcher.
   *
   * @param params Source, scene identity and specimen inputs.
   * @returns A model declaration with handling sites.
   */
  export function create(
    params: AutoMovieArchetypeEasel.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeEasel.Affordance,
    AutoMovieArchetypeEasel.Dimension
  > {
    const { detail, ...easel } = params;
    return dressModel(createEaselArchetype(easel), detail, EASEL_DRESS);
  }

  /**
   * The easel as a composable part, at the sizes of {@link REFERENCE} where the author states
   * no other.
   *
   * It stands as {@link create} stands it, with the same place and control and a site under
   * each foot: `leftFoot`, `rightFoot` and `backFoot`. The reference mass holds for the
   * reference sizes, and any other easel weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareEaselPart(params, REFERENCE);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference easel, metres; `canvasMass` in kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<keyof ISize, "mass">, PartMeasure>>> {
    /** Colours of the built-in pieces, overriding only the named entries of {@link COLORS}. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * Another canvas or board with a site `canvas` on its face. Its port `base` comes to the
     * ledge under the middle of its lower edge.
     */
    readonly canvas?: IAutoMoviePart | IAutoMoviePartUse;

    /** Mass of the easel and its canvas together, kilograms. */
    readonly kg?: number;
  }

  /**
   * The affordance ids:
   *
   * - `canvas`: the canvas' painted face toward `-Z`, where the painter stands,
   *   centred `centre` above the floor. Its `+Y` points out of the face along
   *   `-Z` and its `+X` along the model's `+X`; it is `width` across and `height`
   *   tall, the surface a brush's tip paints on.
   * - `fold`: the third leg's hinge, from standing to lying along the others.
   */
  export type Affordance = "canvas" | "fold";

  /**
   * The canvas' width, height and centre height, the mass, and the frame's
   * sizes, which `ISize` states.
   */
  export type Dimension = keyof ISize | "folded";

  /** What of an easel has a colour of its own. */
  export type Colored = keyof typeof EASEL_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = EASEL_COLORS;

  /** The scene id. */
  export interface IParams extends ISize, AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `easel` when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The easel's size, metres and kilograms. */
  export interface ISize {
    /** The canvas' width along `X`, metres. */
    width: number;

    /** The canvas' height along `Y`, metres. */
    height: number;

    /**
     * The height of the canvas' centre above the floor, metres, set for a
     * standing painter.
     */
    centre: number;

    /** The easel's and canvas' mass together, kilograms. */
    mass: number;

    /** The canvas' own share of that mass, kilograms; an estimated 0.6. */
    canvasMass?: number;

    /** How far the front legs rise above the canvas, metres; an estimated 0.2. */
    rise?: number;

    /**
     * The side of the square bars and the diameter of the third leg, metres; an
     * estimated 0.03.
     */
    bar?: number;

    /** The ledge from its front edge to the legs, metres; an estimated 0.06. */
    ledge?: number;

    /**
     * How far the third leg's foot stands behind the canvas' middle, metres; an
     * estimated 0.5.
     */
    back?: number;

    /** The canvas' thickness on its stretcher, metres; an estimated 0.02. */
    depth?: number;
  }

  /**
   * Reference specimen measurements in metres and kilograms, for display and
   * for callers without a measured easel.
   */
  export const REFERENCE: Readonly<
    Pick<ISize, "width" | "height" | "centre" | "mass">
  > = {
    width: 0.5,
    height: 0.6,
    centre: 1.35,
    mass: 6,
  };
}
