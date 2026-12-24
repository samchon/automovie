import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { ARROW_BANDS } from "../../internal/archery-arrow/ARROW_BANDS";
import { ARROW_COLORS } from "../../internal/archery-arrow/ARROW_COLORS";
import { ARROW_MODELS } from "../../internal/archery-arrow/ARROW_MODELS";
import { ARROW_UNITS } from "../../internal/archery-arrow/ARROW_UNITS";
import { createArrowArchetype } from "../../internal/archery-arrow/createArrowArchetype";

/** Declares an arrow for archery. */
export namespace AutoMovieArchetypeArrow {
  /**
   * An archery arrow standing along `+Y` from its nock at the origin to its
   * point.
   *
   * Built from Aston and Spencer's Mary Rose and Westminster Abbey arrow
   * records (`westminster` and `az472`), the arrow exposes rest affordances
   * with canonicalized zero components: `nock` (butt socket seating on a bow's
   * `nock`), `nockGrip` (precision pinch ahead of the nock for quiver draw and
   * nocking), `shaft` (precision handle along the wooden shaft), and `point`
   * (with `tip` alias) at `(0, length, 0)`. Its body carries wood resting
   * friction when a ground support is named, and optional circular-section
   * aerodynamic drag when `dragCoefficient` is authored.
   *
   * @param params Source location, specimen choice, authored dimensions and id.
   * @param seed Draws unspecified specimen and free dimensions.
   * @returns The arrow model declaration.
   */
  export function create(
    params: AutoMovieArchetypeArrow.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeArrow.Affordance,
    AutoMovieArchetypeArrow.Dimension
  > {
    return createArrowArchetype(params, seed);
  }

  /**
   * Historical arrows: `westminster` (Westminster Abbey arrow, 11 mm shoulder
   * diameter, 50 g) and `az472` (Mary Rose AZ472/19, 62.5 g). A `specimen` is an
   * arrow of its author's, who states its length, diameter and mass.
   */
  export type Model = "specimen" | "westminster" | "az472";

  /**
   * The affordance ids:
   *
   * - `nock`: butt socket at the origin facing `-Y` to seat on a bow's `nock`.
   * - `nockGrip`: precision handle just ahead of the nock for drawing and
   *   nocking.
   * - `shaft`: precision handle centred on the wooden shaft.
   * - `point`: striking point at `(0, length, 0)`, facing `+Y`.
   * - `tip`: alias at `(0, length, 0)` matching `AutoMovieArchetypeProjectile`.
   */
  export type Affordance = "nock" | "nockGrip" | "shaft" | "point" | "tip";

  /**
   * The arrow's dimensions, metres unless stated:
   *
   * - `length`: butt to point, drawn from 715 to 854 mm unless stated; a
   *   `specimen`'s is its author's.
   * - `diameter`: shaft diameter at the shoulder, fixed on `westminster` and
   *   required on `az472` and a `specimen`.
   * - `mass`: kilograms, fixed by a historical arrow and required on a `specimen`.
   * - `pinch`: authored nocking pinch distance ahead of the nock.
   * - `dragCoefficient`: optional dimensionless drag coefficient on the
   *   circular shaft cross-section.
   * - `headLength`, `headWidth`, `headMass`: the head's, given by `head`.
   * - `featherLength`, `featherHeight`, `featherThickness`, `featherPlace`,
   *   `featherMass`: the fletching's, given by `fletching`.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "mass"
    | "pinch"
    | "dragCoefficient"
    | "headLength"
    | "headWidth"
    | "headMass"
    | "featherLength"
    | "featherHeight"
    | "featherThickness"
    | "featherPlace"
    | "featherMass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = ARROW_UNITS;

  /** Historical specimen figures whole. */
  export const MODELS: Readonly<
    Record<
      Exclude<Model, "specimen">,
      Readonly<Partial<Record<Dimension, number>>>
    >
  > = ARROW_MODELS;

  /** The band of each free dimension left open by a specimen. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    ARROW_BANDS;

  /** The parts that have a color of their own. */
  export type Colored = "shaft" | "head" | "feathers";

  /** An arrow's authored colors. */
  export const COLORS: Readonly<Record<Colored, string>> = ARROW_COLORS;

  /** The authored parameters for constructing an arrow. */
  export interface IParams extends Partial<
    Record<
      "length" | "diameter" | "mass" | "pinch" | "dragCoefficient",
      number
    >
  > {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** A historical arrow, drawn from the seed when absent, or `specimen`. */
    model?: Model;

    /** Unique model id in a scene; `arrow` when absent. */
    id?: string;

    /** Support material for ground friction; omitted leaves ground friction unknown. */
    ground?: AutoMovieModelMaterial;

    /** The head; the read specimens are recorded without its size. */
    head?: IHead;

    /** The feathers; the read specimens are recorded without theirs. */
    fletching?: IFletching;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** A four-sided head on the shaft's end, inside the arrow's length. */
  export interface IHead {
    /** From the shaft's end to the point, metres. */
    length: number;

    /** Across its base from corner to corner, metres. */
    width: number;

    /** Its share of the arrow's mass, kilograms. */
    mass: number;
  }

  /** Three feathers a third of a turn apart. */
  export interface IFletching {
    /** Along the shaft, metres. */
    length: number;

    /** Off the shaft's surface, metres. */
    height: number;

    /** Of each feather, metres; an authored 0.0005 when absent. */
    thickness?: number;

    /** From the nock to the feathers' rear end, metres. */
    place: number;

    /** Their share of the arrow's mass together, kilograms. */
    mass: number;
  }
}
