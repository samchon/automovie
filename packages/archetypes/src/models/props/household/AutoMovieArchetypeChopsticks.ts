import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { CHOPSTICKS_COLORS } from "../../../internal/handheld-accessories/CHOPSTICKS_COLORS";
import { CHOPSTICKS_SIZE } from "../../../internal/handheld-accessories/CHOPSTICKS_SIZE";
import { createChopsticksArchetype } from "../../../internal/handheld-accessories/createChopsticksArchetype";
import { declareChopsticksPart } from "../../../internal/household-parts/declareChopsticksPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a pair of chopsticks as a hand holds them, or a single one. */
export namespace AutoMovieArchetypeChopsticks {
  /**
   * Build two equal wooden sticks around the fixed lower stick's `+Z` axis, or
   * one stick lying on the floor along `+Z`.
   *
   * The pair is the pair in a hand: the upper stick pivots around `+X` at the
   * hold, where the thumb lies on it. It closes through `spread` at `pinch`,
   * when both rods meet at the fixed `tips` socket. The grip stays at the hold
   * on the lower stick. `index` is the index pad's contact on the upper stick
   * ahead of the fulcrum at the front of the grip span, on its side away from
   * the lower stick, riding `pinch`. Sticks laid down, picked up or passed one
   * by one are two of `single`, which has the grip and the tips only.
   *
   * @param params Source location, optional scene ID, kind and sizes.
   * @returns The chopsticks declaration with its grip, hinge, pad and tip contact.
   */
  export function create(
    params: AutoMovieArchetypeChopsticks.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeChopsticks.Affordance,
    AutoMovieArchetypeChopsticks.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createChopsticksArchetype(physical),
      detail,
      FITTING_DETAILS.chopsticks,
    );
  }

  /**
   * Fixed `grip`, upper-stick `pinch` hinge, the `index` pad riding it and the
   * fixed `tips` contact socket.
   */
  export type Affordance = "pinch" | "grip" | "index" | "tips";

  /** Every size, as {@link ISize} describes them. */
  export type Dimension = keyof ISize;

  /** `pair`, two sticks in a hand, or `single`, one stick by itself. */
  export type Kind = "pair" | "single";

  /** What of chopsticks has a colour of its own. */
  export type Colored = keyof typeof CHOPSTICKS_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = CHOPSTICKS_COLORS;

  /** Source location, scene ID, kind and sizes. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Authoring source location. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `chopsticks`. */
    id?: string;

    /** A pair in a hand when absent. */
    kind?: Kind;

    /** Sizes in place of the estimated pair's. Only a pair has a `spread`. */
    fixed?: Readonly<Partial<ISize>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Measurements of the wooden rods and the upper stick's travel. */
  export interface ISize {
    /** Length of each rod, metres; 0.24 when absent. */
    length: number;

    /** Diameter of a rod, metres; 0.006 when absent. */
    diameter: number;

    /** From a rod's rear end to the hold, metres; a third of it when absent. */
    hold: number;

    /** Length the fingers cover about the hold, metres; 0.06 when absent. */
    gripLength: number;

    /**
     * Upper-stick travel from rest toward the lower stick, degrees; 12 when
     * absent.
     */
    spread: number;

    /** Whole mass, kilograms; 0.02 for a pair and half of it for one stick. */
    mass: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      pair: true,
      single: true,
    }),
  } as const;

  /** The estimated sizes of a pair and what both sticks weigh. */
  export const REFERENCE: Readonly<Omit<ISize, "hold">> = CHOPSTICKS_SIZE;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, sizes, travel and mass of chopsticks. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** A pair in a hand when absent. */
    readonly kind?: Kind;

    /**
     * Mass of what is declared, kilograms. Absent, sticks of the {@link REFERENCE} have its
     * own and any others weigh by their wood.
     */
    readonly kg?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare one chopstick lying on the origin along `+Z`, or the pair in a hand.
   *
   * Either has `grip` at the hold and `tips`. In a pair the control `pinch` turns the upper
   * stick at the hold, from open at rest to `spread`, where it lies on the lower one at the
   * tips. `index` on the upper stick rides it.
   *
   * @param params What differs from the estimated pair.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareChopsticksPart(params, REFERENCE);
  }
}
