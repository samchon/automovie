import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareHeavyBagPart } from "../../internal/gym-parts/declareHeavyBagPart";
import { HEAVY_BAG_UNITS } from "../../internal/training-apparatus/HEAVY_BAG_UNITS";
import { TRAINING_COLORS } from "../../internal/training-apparatus/TRAINING_COLORS";
import { TRAINING_DRESSES } from "../../internal/training-apparatus/TRAINING_DRESSES";
import { createHeavyBagArchetype } from "../../internal/training-apparatus/createHeavyBagArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A hanging heavy bag, also called a punching bag or sandbag. */
export namespace AutoMovieArchetypeHeavyBag {
  /**
   * A hanging heavy bag: a cylinder of the drawn height and diameter hanging
   * from its hook.
   *
   * It hangs from its `hook` at the origin along `-Y`, with the hook at the
   * middle of its top, or on a chain when one is given. The side struck faces
   * `+Z`. `target` is the bag's face at its middle height, a surface along `+Z`
   * a punch or a kick lands on, `+X` across the bag and its depth the bag's
   * height; `hook` is the hanging point, `+Y` up. Where the hook hangs, a
   * ceiling's or a stand's, is the placement's.
   *
   * The bag swings about its hook to and fro (`swing`), sideways (`sway`) and
   * round itself (`twist`).
   *
   * Use `detail: "high"` for the seams and bound ends of the cover and the links of the chain.
   * A bag that gives under a blow keeps its plain form.
   *
   * @param params The bag's measurements, its chain and how far it gives.
   * @param seed The draw's seed; no dimension is left to draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHeavyBag.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHeavyBag.Affordance,
    AutoMovieArchetypeHeavyBag.Dimension
  > {
    const { detail, ...bag } = params;
    return dressModel(
      createHeavyBagArchetype(bag, seed),
      detail,
      TRAINING_DRESSES.heavyBag,
    );
  }

  /**
   * The affordance ids:
   *
   * - `target`: the struck face at mid-height, `+Y` along `+Z`.
   * - `hook`: the hanging point at the origin.
   * - `swing`: the hinge to and fro, positive away from the striker, degrees.
   * - `sway`: the hinge sideways, positive toward `+X`, degrees.
   * - `twist`: the turn of the bag round itself, degrees.
   */
  export type Affordance = "target" | "hook" | "swing" | "sway" | "twist";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the bag's.
   * - `diameter`: the bag's.
   * - `mass`: the whole with its chain, kilograms.
   * - `chain`: from the hook down to the bag's top.
   * - `chainDiameter`: one strand's.
   * - `chainMass`: all strands together, kilograms.
   * - `swingTravel`: how far the bag swings to any side, degrees; 90 when absent, where
   *   it lies level with its hook.
   * - `twistTravel`: how far it turns round itself either way, degrees; half a turn when
   *   absent.
   */
  export type Dimension =
    | "height" | "diameter" | "mass"
    | "chain" | "chainDiameter" | "chainMass"
    | "swingTravel" | "twistTravel";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = HEAVY_BAG_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `bag`, `chain`: each its own.
   */
  export type Colored = "chain" | "bag";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TRAINING_COLORS.heavyBag;

  /** Measurements of the installed apparatus. */
  export interface IParams extends Record<
    "height" | "diameter" | "mass",
    number
  >, Partial<Record<"swingTravel" | "twistTravel", number>>, AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The chain it hangs on; hung straight from its top when absent. */
    chain?: IChain;

    /** How deep the bag gives under a measured load; rigid when absent. */
    squeeze?: IAutoMovieModelYieldSqueeze;

    /** The model's id, unique in a scene; `heavyBag` when absent. */
    id?: string;
  }

  /** Taut strands from the hook to the rim of the bag's top. */
  export interface IChain {
    /** From the hook down to the bag's top, metres. */
    length: number;

    /** Thickness of one strand, metres. */
    diameter: number;

    /** All strands together, kilograms, part of the whole's `mass`. */
    mass: number;

    /**
     * Strands round the rim; four when absent.
     *
     * @type uint32
     * @minimum 1
     */
    strands?: number;
  }

  /** The band of each free dimension. */
  export const BANDS = {} as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    height: 1.32,
    diameter: 0.35,
    mass: 45,
  } as const;

  /** A hanging heavy bag as one part, metres, degrees and kilograms. */
  export interface IPartParams {
    readonly height?: PartMeasure;
    readonly diameter?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly swingTravel?: PartMeasure;
    readonly twistTravel?: PartMeasure;
    readonly chain?: Readonly<{
      readonly length: PartMeasure;
      readonly diameter: PartMeasure;
      readonly mass: PartMeasure;
      readonly strands?: number;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a hanging heavy bag as one part suspended from `hook` at the origin.
   *
   * Exposes `hook`, `target`, `swing`, `sway` and `twist`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHeavyBagPart(params);
  }
}
