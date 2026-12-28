import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { BALANCE_COLORS } from "../../internal/balance-apparatus/BALANCE_COLORS";
import { BALANCE_DRESSES } from "../../internal/balance-apparatus/BALANCE_DRESSES";
import { BALANCE_POLE_UNITS } from "../../internal/balance-apparatus/BALANCE_POLE_UNITS";
import { createBalancePole } from "../../internal/balance-apparatus/createBalancePole";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareBalancePolePart } from "../../internal/gym-parts/declareBalancePolePart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** The long pole a tightrope walker balances with. */
export namespace AutoMovieArchetypeBalancePole {
  /**
   * A wire walker's balancing pole: a long, heavy rod held across the body.
   *
   * Its middle is at the origin, the pole along `X`. `leftGrip` and `rightGrip`
   * lie `grip` apart about the middle, `+Y` up: the hands take them from above,
   * the left at `+X`. A pole with a measured `drop` runs level between the hands and
   * its ends hang by that much.
   *
   * Use `detail: "high"` for the wrapped middle, the joints and the plugged ends of a
   * straight pole. A pole that hangs in a bow stays plain.
   *
   * @param params The installed measurements and source.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBalancePole.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBalancePole.Affordance,
    AutoMovieArchetypeBalancePole.Dimension
  > {
    const { detail, ...pole } = params;
    return dressModel(
      createBalancePole(pole, seed),
      detail,
      BALANCE_DRESSES.balancePole,
    );
  }

  /** The affordance ids: `leftGrip` and `rightGrip`, `+Y` up, held from above. */
  export type Affordance = "leftGrip" | "rightGrip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: end to end, measured level.
   * - `hand`: along the pole under each hand.
   * - `drop`: how far each end hangs below the hands while the pole is held still.
   * - `diameter`: the rod's thickness.
   * - `grip`: between the two grips.
   * - `mass`: kilograms.
   */
  export type Dimension = "length" | "diameter" | "grip" | "hand" | "mass" | "drop";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BALANCE_POLE_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `pole`: all of it.
   */
  export type Colored = "pole";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = BALANCE_COLORS.balancePole;

  /** Measurements of one specimen. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Record<Exclude<Dimension, "drop">, number>,
      Partial<Record<"drop", number>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `balancePole` when absent. */
    id?: string;
  }

  /** This apparatus has no measured sampling bands. */
  export const BANDS = {} as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    length: 6,
    grip: 0.6,
    hand: 0.12,
    diameter: 0.03,
    mass: 8,
  } as const;

  /** A pole that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends
      Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The whole pole, kilograms. */
    readonly massKg?: PartMeasure;

    /** Its matter; `wood` when absent. */
    readonly material?: string;

    /** `#rrggbb`. */
    readonly color?: string;
  }

  /**
   * Declare a balancing pole as one part whose `base` is its middle between the hands, the
   * pole along `X`.
   *
   * It has the sites `leftGrip` and `rightGrip`. One with a `drop` keeps its bowed shape
   * however it is moved.
   *
   * @param params The sizes and the weight; those of {@link REFERENCE} when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBalancePolePart(params);
  }
}
