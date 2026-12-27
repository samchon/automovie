import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { RAIL_PLATFORM_BUILD } from "../../../internal/road-vehicle-geometry/RAIL_PLATFORM_BUILD";
import { RAIL_PLATFORM_COLORS } from "../../../internal/road-vehicle-geometry/RAIL_PLATFORM_COLORS";
import { createPlatformRailCarriageArchetype } from "../../../internal/road-vehicle-geometry/createPlatformRailCarriageArchetype";
import { RAIL_PLATFORM_DRESS } from "../../../internal/vehicle-detail/RAIL_PLATFORM_DRESS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a station platform beside a rail vehicle. */
export namespace AutoMovieArchetypeRailPlatform {
  /**
   * The affordance ids:
   *
   * - `platform`: the platform's top, an unrotated surface with `+Y` up.
   * - `platformEdge`: the track side's edge, a ledge along `Z` at the top.
   */
  export type Affordance = "platform" | "platformEdge";

  /** Source location, optional scene id and optional sizes. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Unique scene id; defaults to `railPlatform`. */
    id?: string;

    /** Replaces figures of `BUILD`. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What the platform is built to, metres unless stated. */
  export interface IBuild {
    /** Width over all of the vehicle the platform serves. */
    vehicleWidth: number;

    /** Between the vehicle's side and the platform's edge. */
    gap: number;

    /** The platform's top above the rail, level with the vehicle's floor. */
    height: number;

    /** The platform's length along the track. */
    length: number;

    /** From the platform's edge to its back. */
    depth: number;

    /** Width of the contrasting strip along the edge, part of the depth. */
    strip: number;

    /** Density of the platform, kilograms per cubic metre. */
    density: number;
  }

  /** What the platform is built to where `build` says nothing. */
  export const BUILD: Readonly<IBuild> = RAIL_PLATFORM_BUILD;

  /**
   * The parts that have a color of their own:
   *
   * - `strip`: the strip along the edge.
   * - `deck`: the platform behind it.
   */
  export type Colored =
    | "strip"
    | "deck";

  /** The authored colors of a platform whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = RAIL_PLATFORM_COLORS;

  /**
   * One stretch of a level-boarding platform. Its origin and axes are those of
   * the vehicle beside it, centred across and along at rail-top height: the
   * platform is on +X and its track-facing edge runs along Z.
   *
   * @param params Source location, optional scene id and sizes.
   * @returns The platform model declaration with its top and its track edge.
   */
  export function create(
    params: IParams,
  ): IAutoMovieModelDeclaration<Affordance, never> {
    return dressModel(
      createPlatformRailCarriageArchetype(params),
      params.detail,
      RAIL_PLATFORM_DRESS,
    );
  }
}
