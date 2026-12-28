import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareRackPart } from "../../internal/gym-parts/declareRackPart";
import { LOAD_COLORS } from "../../internal/load-models/LOAD_COLORS";
import { LOAD_DRESSES } from "../../internal/load-models/LOAD_DRESSES";
import { RACK_BANDS } from "../../internal/load-models/RACK_BANDS";
import { RACK_UNITS } from "../../internal/load-models/RACK_UNITS";
import { createRack } from "../../internal/load-models/createRack";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A squat rack: two uprights with hooks that hold a barbell. */
export namespace AutoMovieArchetypeRack {
  /**
   * A squat rack: two uprights bored with holes, each with a hook a barbell rests
   * on, standing on feet that a crossbar ties behind.
   *
   * It stands on the floor with the middle between its uprights at the origin,
   * the uprights on either side of `X`, the hooks reaching toward `-Z`, where the
   * lifter stands. `rest` is the place between the two hooks where the bar's
   * middle lies, on the bar's axis, with `+Y` up. With `safety`, an arm under
   * each hook catches a bar the lifter lets go.
   *
   * Use `detail: "high"` for uprights and feet of rolled tube with eased plates.
   *
   * @param params The rack's sizes, its holes, its feet and its safety arms.
   * @param seed Selects any free catalogue dimensions.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeRack.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRack.Affordance,
    AutoMovieArchetypeRack.Dimension
  > {
    const { detail, ...rack } = params;
    return dressModel(createRack(rack, seed), detail, LOAD_DRESSES.rack);
  }

  /**
   * The affordance ids: `rest`, where a bar laid on both hooks has its middle,
   * on the bar's axis, `+Y` up; `safety`, the top of the two safety arms, midway
   * along them, `+Y` up, on a rack that has them; `pin`, the vertical slider
   * carrying both hooks between the lowest and highest pins on a multi-pin rack.
   */
  export type Affordance = "rest" | "safety" | "pin";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the uprights'.
   * - `width`: between the uprights' middles.
   * - `pin`, `pitch`: adjustment index and distance between pin holes.
   * - `rest`: a resting bar's axis above the floor.
   * - `mass`: kilograms.
   * - `post`: the side of an upright and of a foot.
   * - `hook`, `lip`: a hook's reach and its thickness.
   * - `barDiameter`: the shaft that rests on the hooks.
   * - `lowest`, `highest`: a resting bar's axis on the first pin and on the last.
   * - `hole`: a hole's diameter.
   * - `front`, `rear`: how far the feet run ahead of an upright and behind it.
   * - `safetyHeight`, `safetyReach`, `safetyThickness`: the safety arms' top above
   *   the floor, their length ahead of the uprights and their thickness.
   */
  export type Dimension =
    | "height" | "width" | "rest" | "mass" | "post" | "hook" | "lip" | "barDiameter"
    | "pin" | "pitch" | "lowest" | "highest" | "hole" | "front" | "rear"
    | "safetyHeight" | "safetyReach" | "safetyThickness";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = RACK_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `frame`: the uprights, the feet and the tie.
   * - `metal`: the hooks and the safety bars.
   */
  export type Colored = "frame" | "metal";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LOAD_COLORS.rack;

  /**
   * The parameters. A rack that states neither `lowest`, `pitch` nor `pins` holds
   * a bar at every height the competition rules ask for.
   */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    height: number;
    width: number;
    mass: number;
    /** Upright width, hook reach and hook plate thickness in metres. */
    post: number;
    hook: number;
    lip: number;
    /** Diameter of the supported shaft, metres. */
    barDiameter: number;
    /** Pin index from the lowest bar position; drawn when absent. */
    pin?: number;
    /** Height of a bar's axis on pin 0, metres; the rules' 1 m when absent. */
    lowest?: number;
    /** Distance between two holes, metres; the rules' 25 mm when absent. */
    pitch?: number;
    /**
     * Holes of an upright; the rules' 29 when absent.
     *
     * @type uint32
     * @minimum 1
     */
    pins?: number;
    /** Diameter of a hole, metres; a share of the pitch when absent. */
    hole?: number;
    /** Length of the feet ahead of each upright, metres; estimated when absent. */
    front?: number;
    /** Length of the feet behind each upright, metres; estimated when absent. */
    rear?: number;
    /** An arm under each hook that catches the bar; none when absent. */
    safety?: ISafety;

    /** The model's id, unique in a scene; `rack` when absent. */
    id?: string;
  }

  /** Two level arms toward the lifter, one on each upright. */
  export interface ISafety {
    /** Top of the arms above the floor, metres, under the hooks. */
    height: number;

    /** Length ahead of the uprights, metres. */
    reach: number;

    /** Thickness of an arm, metres. */
    thickness: number;
  }

  /** The band of the pin that a bar rests on. */
  export const BANDS: Readonly<Record<"pin", IAutoMovieModelBand>> = RACK_BANDS;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    width: 1.1,
    height: 2,
    post: 0.06,
    hook: 0.08,
    lip: 0.02,
    barDiameter: 0.028,
    mass: 54,
  } as const;

  /** A squat rack as one part, metres and kilograms. */
  export interface IPartParams {
    readonly height?: PartMeasure;
    readonly width?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly post?: PartMeasure;
    readonly hook?: PartMeasure;
    readonly lip?: PartMeasure;
    readonly barDiameter?: PartMeasure;
    readonly pin?: PartMeasure;
    readonly lowest?: PartMeasure;
    readonly pitch?: PartMeasure;
    readonly pins?: number;
    readonly hole?: PartMeasure;
    readonly front?: PartMeasure;
    readonly rear?: PartMeasure;
    readonly safety?: Readonly<{
      readonly height: PartMeasure;
      readonly reach: PartMeasure;
      readonly thickness: PartMeasure;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a squat rack as one part standing on the floor with hooks toward `-Z`.
   *
   * Exposes `rest`, optional `safety` and `pin` slider on multi-pin racks.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareRackPart(params);
  }
}
