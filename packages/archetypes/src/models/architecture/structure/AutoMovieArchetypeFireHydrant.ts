import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareFireHydrantPart } from "../../../internal/architecture-parts/declareFireHydrantPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { STREET_FIXTURE_BANDS } from "../../../internal/street-fixtures/STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_UNITS } from "../../../internal/street-fixtures/STREET_FIXTURE_UNITS";
import type { StreetFixtureDimension } from "../../../internal/street-fixtures/StreetFixtureDimension";
import { createFireHydrantArchetype } from "../../../internal/street-fixtures/createFireHydrantArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a fire hydrant with its operating nut and its outlets. */
export namespace AutoMovieArchetypeFireHydrant {
  /**
   * A ground-standing hydrant with its operating nut and the outlets it has, one
   * pumper and two hose nozzles where its author names none.
   *
   * The pumper points toward +Z and the hose sockets toward each side. Each
   * socket sits on the face of its nozzle. The lowest point of
   * the fixture stands on Y = 0.
   *
   * @param params The scene identifier and the author's measures.
   * @param seed Resolves unspecified values.
   * @returns The model declaration.

   */
  export function create(
    params: AutoMovieArchetypeFireHydrant.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFireHydrant.Affordance,
    StreetFixtureDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createFireHydrantArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.fireHydrant,
    );
  }

  /**
   * The affordance ids. The outlets stand at the nozzles' height
   * (`nozzleHeight`), and each outlet is a socket a hose couples onto, its `+Y`
   * pointing out of the opening:
   *
   * - `pumper`: the large pumper outlet's mouth on `+Z`, `pumperReach` out from
   *   the barrel's axis.
   * - `leftHoseMouth`, `rightHoseMouth`: the two hose outlets' mouths on `+X` and `-X`,
   *   `hoseReach` out from the axis.
   * - `nut`: the operating nut's top at `height`, an unrotated knob frame with
   *   `+Y` up that a hydrant wrench turns, the nut with it, to open the valve.
   */
  export type Affordance = "leftHoseMouth" | "rightHoseMouth" | "nut" | "pumper";

  /**
   * The dimensions, metres, degrees and kilograms. The heights and reaches an
   * author leaves out are those of one maker's drawing, and the bores and the
   * nut's width those of another's. A nut whose height is absent is as high as
   * it is wide, and one whose turn is absent has no stated stop.
   */
  export type Dimension =
    | "diameter"
    | "height"
    | "hoseBore"
    | "hoseReach"
    | "mass"
    | "nozzleHeight"
    | "nut"
    | "nutHeight"
    | "nutTurn"
    | "pumperBore"
    | "pumperReach";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STREET_FIXTURE_UNITS;

  /** The published figures of a fire hydrant. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    STREET_FIXTURE_BANDS.hydrant;

  /** An outlet a hydrant may have: its pumper nozzle, or a hose nozzle to a side. */
  export type Outlet = "pumper" | "hoseLeft" | "hoseRight";

  /** The parts whose color an author may choose: the barrel with its nozzles and the operating nut. */
  export type Colored = "body" | "nut";

  /** The numeric overrides and optional scene identifier. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    diameter: number;
    /** A unique scene identifier, defaulting to the saved family name. */
    id?: string;

    /** Its outlets, each named once; all three when absent. Only these have sizes and sockets. */
    outlets?: readonly Outlet[];

    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Reference barrel diameter and mass in metres and kilograms. */
  export const REFERENCE = { diameter: 0.22, mass: 120 } as const;

  /** Parameters for declaring a fire hydrant as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** Outlets carried by this hydrant; all three when omitted. */
    readonly outlets?: readonly Outlet[];

    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a fire hydrant as a reusable part exposing `nut` control/site and outlet mouth sites.
   * Supports `detail: "low"` and `detail: "high"` (flanged barrel, pentagon nut and capped nozzles) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareFireHydrantPart(params);
  }
}
