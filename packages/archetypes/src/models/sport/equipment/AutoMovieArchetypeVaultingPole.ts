import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelBend,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { VAULTING_POLE_BANDS } from "../../../internal/sport-implements/VAULTING_POLE_BANDS";
import { VAULTING_POLE_SERIES } from "../../../internal/sport-implements/VAULTING_POLE_SERIES";
import { VAULTING_POLE_UNITS } from "../../../internal/sport-implements/VAULTING_POLE_UNITS";
import { createVaultingPoleArchetype } from "../../../internal/sport-implements/createVaultingPoleArchetype";
import { declareVaultingPolePart } from "../../../internal/sport-parts/declareVaultingPolePart";

/** The long pole a pole vaulter runs with, plants and bends. */
export namespace AutoMovieArchetypeVaultingPole {
  /**
   * A vaulting pole: a long, smooth tube a vaulter runs with, plants in the box
   * and swings on.
   *
   * The pole stands on its plant end at the origin, its length along `+Y`.
   * `tip` is the plant end, its `+Y` pointing out of the end along the pole, so
   * a planting act puts it on the floor or in the box. The two hands hold it in
   * two bands near the top: `topGrip`, the upper hand's, and `lowerGrip`, the
   * lower hand's below it, each a `handle` along the pole whose sites name a
   * hand's place; `shaftGrip` is the whole tube as one two-hand bar, for a carry or
   * a pick-up anywhere along it. `rating` is the maker's stiffness rating, the
   * vaulter's weight the pole is made for, kilograms.
   *
   * The pole bends as a chain of straight links on hinges (`bend1` up to
   * `bend<n-1>`), from the plant end to the top hand's band: the topmost link,
   * which carries both bands' top and the pole's top end, is fixed in the
   * model, and each hinge turns the link below it about `+X`, riding the hinge
   * above, so a positive travel bows the pole toward `+Z`, away from the hands
   * that take it from `-Z`, and a negative one toward `-Z`, as a round tube
   * bends either way; `tip` rides the lowest hinge. The hinges stop at the
   * deepest bend a fibreglass pole survives, or at the author's own.
   *
   * @param params The pole's series and any dimension the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeVaultingPole.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeVaultingPole.Affordance,
    AutoMovieArchetypeVaultingPole.Dimension
  > {
    return createVaultingPoleArchetype(params, seed);
  }

  /** A hinge of the chain, by its place from the plant end. */
  export type Bend = `bend${number}`;

  /**
   * The affordance ids:
   *
   * - `tip`: the plant end at the bottom, facing down along the pole.
   * - `topGrip`: the upper hand's band near the top, taken from `-Z`.
   * - `lowerGrip`: the lower hand's band, `spacing` below the upper.
   * - `shaftGrip`: the whole pole as one two-hand bar.
   * - `bend<k>`: the chain's hinges, the `k`th link's top from the plant end.
   */
  export type Affordance = "tip" | "topGrip" | "lowerGrip" | "shaftGrip" | Bend;

  /** What rides a hinge: the hinge, none on the topmost link. */
  export interface IRidden {
    /** The hinge; absent on the topmost link. */
    rides?: Bend;
  }

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the plant end to the top.
   * - `diameter`: the tube's.
   * - `hold`: the upper hand's top edge below the pole's top.
   * - `spacing`: the lower hand below the upper.
   * - `mass`: kilograms.
   * - `rating`: the maker's stiffness rating, kilograms: the vaulter's weight the
   *   pole is made for.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "hold"
    | "spacing"
    | "mass"
    | "rating";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = VAULTING_POLE_UNITS;

  /** UCS Spirit's series read with a length. */
  export type Series = keyof typeof VAULTING_POLE_SERIES;

  /**
   * Each series' length, metres: UCS Spirit's poles run
   * "from 7 ft 8 in (the 235 series) to 17 ft 1 in (the 520 series)"
   * (https://ucsspirit.com/products/ucs-spirit-vaulting-poles), and its 305
   * series pole is 10 ft, rated 90 lb (https://spiritpoles.com/305-40-10-90lb).
   * The full series list was not readable, so only these three are built.
   */
  export const SERIES: Readonly<
    Record<Series, Readonly<Partial<Record<Dimension, number>>>>
  > = VAULTING_POLE_SERIES;

  /**
   * The parts that have a color of their own:
   *
   * - `pole`: all of it.
   */
  export type Colored = "pole";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.vaultingPole;

  /**
   * The parameters: the series, and any free dimension the author states, inside
   * the maker's range or not.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    hold: number;
    spacing: number;
    diameter: number;
    mass: number;
    handLength: number;
    /**
     * This pole's own bend: the least share of its length between plant and hand
     * it is bent to, and how finely its chain is cut. What is left out is 0.6 of that
     * length, links of at most 0.2 m and at most 5 halvings.
     */
    bend?: Partial<Pick<IAutoMovieModelBend, "shortest" | "longest" | "halvings">>;
    /** UCS Spirit's series, which fixes the length; drawn from the seed when neither it nor a `length` is stated. */
    series?: Series | "specimen";

    /** The model's id, unique in a scene; `vaultingPole` when absent. */
    id?: string;
  }

  /** The band of each free dimension. */
  export const BANDS: Readonly<
    Partial<Record<Exclude<Dimension, "length">, IAutoMovieModelBand>>
  > = VAULTING_POLE_BANDS;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    series: kindsOf<Series>(VAULTING_POLE_SERIES),
  } as const;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = {
    hold: 0.1,
    spacing: 0.45,
    diameter: 0.03,
    mass: 1.5,
    handLength: 0.1,
  } as const;

  /** A pole that is one part, each size as {@link Dimension} describes it. */
  export interface IPartParams
    extends Readonly<Partial<Record<"length" | "hold" | "spacing", PartMeasure>>> {
    /** The series whose length stands where none is stated; `235` when absent. */
    readonly series?: Series;
    readonly diameter?: PartMeasure;

    /** How much of the pole either hand takes, metres; 0.1 when absent. */
    readonly handLength?: PartMeasure;

    /**
     * How far the direction of the pole may turn between the plant end and the upper hand,
     * degrees either way; 190 when absent, where the ends of a fibreglass pole come as near as
     * it survives.
     */
    readonly turn?: PartMeasure;

    /**
     * The straight links that it bends in; as many as keep each within 0.2 m when absent.
     *
     * @type uint32
     * @minimum 1
     */
    readonly links?: number;

    /** The pole, kilograms; 1.5 when absent. */
    readonly massKg?: PartMeasure;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a vaulting pole as one part that stands on its plant end at `base`.
   *
   * The controls `bend1`, nearest the plant end, up to the upper hand turn the link below them
   * about `+X`, in degrees, so that equal positive ones bow the pole toward `+Z`. What the
   * upper hand holds stays where it is. The other sites are those of {@link Affordance}.
   *
   * @param params The series and any size in place of its own or of {@link REFERENCE}.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareVaultingPolePart(params);
  }
}
