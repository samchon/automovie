import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelFriction,
  IAutoMoviePartAssembly,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareFloorSliderPart } from "../../internal/gym-parts/declareFloorSliderPart";
import { FLOOR_SLIDER_UNITS } from "../../internal/strength-equipment/FLOOR_SLIDER_UNITS";
import { STRENGTH_COLORS } from "../../internal/strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../../internal/strength-equipment/STRENGTH_DRESSES";
import { createFloorSlider } from "../../internal/strength-equipment/createFloorSlider";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** One disc that a foot or a hand slides over the floor on. */
export namespace AutoMovieArchetypeFloorSlider {
  /**
   * Declares one slider lying on the floor over the origin.
   *
   * It has no joint: it slides under the foot or hand that presses on it, as far
   * as the friction of its two faces lets it. A pair is two of them.
   *
   * Use `detail: "high"` for a domed pad on a base with a turned-up edge.
   *
   * @param params The slider's own measures.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeFloorSlider.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFloorSlider.Affordance,
    AutoMovieArchetypeFloorSlider.Dimension
  > {
    const { detail, ...slider } = params;
    return dressModel(
      createFloorSlider(slider, seed),
      detail,
      STRENGTH_DRESSES.floorSlider,
    );
  }

  /** `tread`: the padded face a foot, a knee or a hand presses on. */
  export type Affordance = "tread";

  /** Every dimension, described at the parameters. */
  export type Dimension = "diameter" | "thickness" | "base" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = FLOOR_SLIDER_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The parts that have a color of their own:
   *
   * - `plate`: what slides.
   * - `pad`: what the hand or the foot stands on.
   */
  export type Colored = "plate" | "pad";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STRENGTH_COLORS.floorSlider;

  /** One slider. Lengths are in metres. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `floorSlider` when absent. */
    id?: string;

    /** Across the disc. */
    diameter: number;

    /** Through the whole slider, its pad included. */
    thickness: number;

    /** Through the hard plate under the pad. */
    base: number;

    /** One slider, kilograms. */
    mass: number;

    /** What slides on the floor: plastic on carpet, felt or fabric on wood. */
    underside: AutoMovieModelMaterial;

    /** What the foot or the hand presses on. */
    topside: AutoMovieModelMaterial;

    /** Measured friction of the underside on the floors it is used on. */
    friction?: readonly IAutoMovieModelFriction[];
  }

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    diameter: 0.1778,
    thickness: 0.012,
    base: 0.004,
    mass: 0.159,
    underside: "plastic",
    topside: "foam",
  } as const;

  /** A slider that is one part, each size as {@link IParams} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** One slider, kilograms. */
    readonly massKg?: PartMeasure;

    /** What slides on the floor; `plastic` when absent. */
    readonly underside?: string;

    /** What the foot or the hand presses on; `foam` when absent. */
    readonly topside?: string;

    /** Measured friction of the underside on the floors it is used on. */
    readonly friction?: readonly IAutoMovieRigMaterial.IPair[];

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare one slider as a part that lies on the floor over `base`, its pad at the site
   * `tread`.
   *
   * @param params The sizes, the weight and the two faces; those of {@link REFERENCE} when
   *   absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFloorSliderPart(params);
  }
}
