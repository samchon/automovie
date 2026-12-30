import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { GROOMING_BRUSH_BANDS } from "../../../internal/animal-care-props/GROOMING_BRUSH_BANDS";
import { GROOMING_BRUSH_COLORS } from "../../../internal/animal-care-props/GROOMING_BRUSH_COLORS";
import { GROOMING_BRUSH_MODELS } from "../../../internal/animal-care-props/GROOMING_BRUSH_MODELS";
import { GROOMING_BRUSH_UNITS } from "../../../internal/animal-care-props/GROOMING_BRUSH_UNITS";
import { createGroomingBrushArchetype } from "../../../internal/animal-care-props/createGroomingBrushArchetype";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { declareGroomingBrushPart } from "../../../internal/animal-parts/declareGroomingBrushPart";

/** A body brush for the coat of a horse. */
export namespace AutoMovieArchetypeGroomingBrush {
  /**
   * A horse's body brush: a flat wooden back held in the palm and a block of
   * bristles under it.
   *
   * The brush lies with its back up and its bristles down, its length along
   * `+Z`. The hand holds it over its back, the palm facing down onto it, so the
   * bristles face the way the palm does: `grip` is the back's top, facing up,
   * and `face` is the bristles' working face, facing down. Length, width and bristle depth stay
   * together in one product row, unless the brush is a specimen of the author's
   * own. Supply the back thickness and mass. High `detail` shows the rows of tufts and
   * rounds the back.
   *
   * @param params Any dimension the author fixes, and the model's id.
   * @param seed The seed for selecting a brush row.
   * @returns The brush declaration.
   */
  export function create(
    params: AutoMovieArchetypeGroomingBrush.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance> {
    return createGroomingBrushArchetype(params, seed);
  }
  /**
   * The contacts: `grip`, the back's top the palm lies on, facing up; `face`,
   * the bristles' working face, facing down.
   */
  export type Affordance = "grip" | "face";

  /**
   * The dimensions, metres: the brush's `length`, its `width` and its `bristle`
   * depth.
   */
  export type Dimension = "length" | "width" | "bristle";

  /** The two makers' brushes read, or the author's own. */
  export type Model = keyof typeof GROOMING_BRUSH_MODELS | "specimen";

  /**
   * The parameters: which brush it is, any dimension the author states, and the
   * model's id.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /**
     * Which maker's brush it is, or a specimen, whose dimensions the author states
     * all; drawn from the seed when absent.
     */
    model?: Model;

    /** Thickness of the wooden back in metres. */
    backThickness: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** Complete brush mass in kilograms. */
    mass: number;
    /** The model's id, unique in a scene; `groomingBrush` when absent. */
    id?: string;
  }

  /** What has a color of its own: the `bristles` and the wooden `back`. */
  export type Colored = keyof typeof GROOMING_BRUSH_COLORS;

  /** The authored colors of a brush whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = GROOMING_BRUSH_COLORS;

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    GROOMING_BRUSH_UNITS;

  /** Each dimension's band, between the two brushes read. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieModelBand>> = GROOMING_BRUSH_BANDS;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Exclude<Model, "specimen">>(GROOMING_BRUSH_MODELS),
  } as const;

  /** Reference measurements in kilograms and metres. */
  export const REFERENCE = { mass: 0.2, backThickness: 0.02 } as const;

  /** Parameters for the pure declarative grooming brush part template. */
  export interface IPartParams {
    readonly model?: Model;
    readonly length?: PartMeasure;
    readonly width?: PartMeasure;
    readonly bristle?: PartMeasure;
    readonly backThickness?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Declare a pure composable grooming brush leaf exposing `grip` and bristle `face`. */
  export function part(params?: IPartParams): IAutoMoviePartLeaf {
    return declareGroomingBrushPart(params);
  }
}
