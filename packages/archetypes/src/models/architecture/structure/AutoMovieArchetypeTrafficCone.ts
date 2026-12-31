import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareTrafficConePart } from "../../../internal/architecture-parts/declareTrafficConePart";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import { STREET_FIXTURE_MODELS } from "../../../internal/street-fixtures/STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "../../../internal/street-fixtures/STREET_FIXTURE_UNITS";
import type { StreetFixtureDimension } from "../../../internal/street-fixtures/StreetFixtureDimension";
import { TRAFFIC_CONE_NIGHT_COLLARS } from "../../../internal/street-fixtures/TRAFFIC_CONE_NIGHT_COLLARS";
import { createTrafficConeArchetype } from "../../../internal/street-fixtures/createTrafficConeArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a hollow traffic cone on its square foot. */
export namespace AutoMovieArchetypeTrafficCone {
  /**
   * A hollow traffic cone with its top grasp and square base on the pavement.
   *
   * The shell is open below through its foot plate and closed by nothing at its
   * tip. A maker's measures shape the 28 in cone, the author's any other. The
   * lowest point of the fixture stands on Y = 0.
   *
   * @param params The scene identifier, model choice and supported dimension
   *   overrides.
   * @param seed Resolves unspecified values.
   * @returns The model declaration.

   */
  export function create(
    params: AutoMovieArchetypeTrafficCone.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTrafficCone.Affordance,
    StreetFixtureDimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createTrafficConeArchetype(physical, seed),
      detail,
      FITTING_DETAILS.trafficCone,
    );
  }

  /**
   * The MUTCD's traffic cone classes (2009 MUTCD Section 6F.64), each fixing
   * the cone's `height`:
   *
   * - `cone 18 in`: the 18 in cone.
   * - `cone 28 in`: the 28 in cone.
   */
  export type Model = keyof typeof STREET_FIXTURE_MODELS.trafficCone;

  /**
   * The affordance id `top`: the cone's tip at its `height`, a handle one hand
   * grips in a power grip to lift or carry the cone. Its frame sits on the axis
   * with `+X` up the cone and `+Y` along `+Z`; any turn about the axis is the
   * same grasp.
   */
  export type Affordance = "top";

  /** The parts whose color an author may choose: the shell, its collars and its foot plate. */
  export type Colored = "cone" | "collar" | "base";

  /** A collar round the cone. */
  export interface ICollar {
    /** Its upper edge below the cone's tip, along the axis, metres. */
    below: number;
    /** Its height along the axis, metres. */
    height: number;
  }

  /**
   * The two retroreflective bands of a cone of 28 to 36 in, from the tip down:
   * 6 in and 4 in high, 2 in apart, the upper one 3 1/2 in below the tip, the
   * middle of the 3 to 4 in that the manual allows.
   */
  export const NIGHT_COLLARS: readonly ICollar[] = TRAFFIC_CONE_NIGHT_COLLARS;

  /**
   * The dimensions an author may state, in the same units. `height` belongs to a
   * `specimen`, since a class fixes it.
   */
  export type Fixed = "height" | "mass" | "wall";

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension =
    | "base"
    | "baseHeight"
    | "foot"
    | "height"
    | "mass"
    | "tip"
    | "wall";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STREET_FIXTURE_UNITS;

  /** The read cone classes with the figures each fixes. */
  export const MODELS: Readonly<
    Record<Model, IAutoMovieModelOption<StreetFixtureDimension>>
  > = STREET_FIXTURE_MODELS.trafficCone;

  /**
   * The numeric overrides and optional scene identifier. The model fixes the
   * height class. A cone whose `wall` is absent is an estimated 4 mm thick.
   */
  export interface IParams
    extends Partial<Record<Fixed, number>>, AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    /** Plate thickness in metres. */
    baseHeight: number;
    /**
     * The foot plate's side and the cone's diameters at its foot and its tip, of
     * the 18 inch cone or a specimen. The 28 inch model supplies these.
     */
    base?: number;
    foot?: number;
    tip?: number;
    /**
     * The collars from the tip down, apart or touching; `NIGHT_COLLARS`
     * are the manual's, an empty list leaves the cone plain. Absent, one collar
     * covers the middle third of the cone, an authored look.
     */
    collars?: readonly ICollar[];
    /**
     * `published`, when absent, is one of the classes. `specimen` is a cone the
     * author measured, who then states every dimension.
     */
    source?: "published" | "specimen";
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The road-class model, drawn from the seed when omitted. */
    model?: Model;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    model: kindsOf<Model>(STREET_FIXTURE_MODELS.trafficCone),
  } as const;

  /** Reference measurements for each cone class, in metres and kilograms. */
  export const REFERENCE = {
    "cone 18 in": {
      baseHeight: 0.025,
      base: 0.27,
      foot: 0.19,
      tip: 0.05,
      mass: 1.4,
    },
    "cone 28 in": { baseHeight: 0.025 },
  } as const;

  /** Parameters for declaring a hollow traffic cone as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** MUTCD cone class (`"cone 18 in"` or `"cone 28 in"`). Defaults to `"cone 28 in"`. */
    readonly model?: Model;

    /** `"published"` (default) uses the road class; `"specimen"` takes authored dimensions. */
    readonly source?: "published" | "specimen";

    /** Reflective collars from the tip down; omitted uses one collar over the middle third. */
    readonly collars?: readonly ICollar[];

    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a hollow traffic cone as a reusable part exposing the `top` grasp site.
   * Supports `detail: "low"` and `detail: "high"` (bevelled foot plate) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTrafficConePart(params);
  }
}
