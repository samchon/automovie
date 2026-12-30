import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IScenicContainerInputs } from "../../../internal/container-geometry/IScenicContainerInputs";
import { MOLDED_CRATE_BUILD } from "../../../internal/container-geometry/MOLDED_CRATE_BUILD";
import { MOLDED_CRATE_COLORS } from "../../../internal/container-geometry/MOLDED_CRATE_COLORS";
import { SCENIC_CONTAINER_BANDS } from "../../../internal/container-geometry/SCENIC_CONTAINER_BANDS";
import { SCENIC_CONTAINER_UNITS } from "../../../internal/container-geometry/SCENIC_CONTAINER_UNITS";
import { createMoldedCrateArchetype } from "../../../internal/container-geometry/createMoldedCrateArchetype";
import { declareMoldedCratePart } from "../../../internal/container-parts/declareMoldedCratePart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Constructs an open molded crate with a supported floor inside its ribbed
 * walls.
 */
export namespace AutoMovieArchetypeMoldedCrate {
  /**
   * Build a ribbed crate around a flat floor, with its bottom at Y zero.
   *
   * The upward `inside` rectangle lies on the floor inside the side walls.
   *
   * @param params Optional scene ID, sizes, mass, build and hand holds. Without
   *   sizes it is the published crate. The default ID is `scenicContainer`.
   * @param seed Explicit seed for any sourced ranges.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeMoldedCrate.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMoldedCrate.Affordance,
    AutoMovieArchetypeMoldedCrate.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createMoldedCrateArchetype(own, seed),
      detail,
      PROP_DETAILS.moldedCrate,
    );
  }

  /** The outside sizes and mass, plus the rib height and spare hand clearance in metres for open sides. */
  export type Dimension = IScenicContainerInputs.Dimension | "ribHeight" | "handSpace";

  /**
   * `inside` is the upward rectangle supported by the crate floor within its
   * walls. With `handHolds`, `frontLeftGrip`, `frontRightGrip`, `rearLeftGrip`
   * and `rearRightGrip` are hook grips on the side rims over their openings,
   * `+Y` down, left `+X`, front `+Z`, the hand closing along `+Z`.
   */
  export type Affordance =
    | "inside"
    | "frontLeftGrip"
    | "frontRightGrip"
    | "rearLeftGrip"
    | "rearRightGrip";

  /** How a crate is made; shares are of its outside sizes. */
  export interface IBuild {
    /** Heights of the floor and of the rail round the rim. */
    floor: number;
    rail: number;

    /** Thickness of rails and ribs as a share of the shorter side. */
    wall: number;

    /** Ribs of a front or back wall, the outer two at its ends. */
    ribs: number;

    /** Ribs of a side wall, whose ends the front and back walls hold. */
    sideRibs: number;

    /** The openings of the side walls, which {@link IParams.handHolds} makes. */
    hold: IHold;
  }

  /** An opening under a side rim for two hands, metres. */
  export interface IHold {
    /** Its height. */
    height: number;

    /** Height of the bar under it, which the side ribs carry. */
    sill: number;

    /** Distance of the middle of a hand from the end of the side rim. */
    fromEnd: number;

    /** How much of the rim each hand has; as far as the rim's end when absent. */
    breadth?: number;
  }

  /** The build of a crate whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = MOLDED_CRATE_BUILD;

  /** What has a color of its own: the whole `crate`. */
  export type Colored = "crate";

  /** The color where the author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = MOLDED_CRATE_COLORS;

  /** Optional scene ID, outside sizes, mass and build. */
  export interface IParams
    extends AutoMovieArchetypeDetail.IOptions, IScenicContainerInputs {
    /**
     * Whose sizes these are. `published` is the crate of the measured bands. A
     * `specimen` states its own width, depth, height and mass.
     *
     * @default "published"
     */
    sizes?: "published" | "specimen";

    /** What the crate is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * Opens each side wall under its rim for two hands, over a sill, and adds
     * the corner lift grips. Absent, the side ribs leave no room for a hand.
     */
    handHolds?: true;
  }

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    { ...SCENIC_CONTAINER_UNITS, ribHeight: "m", handSpace: "m" };

  /** The published crate's outside sizes and mass. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    SCENIC_CONTAINER_BANDS.moldedCrate;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes and mass of a crate. Absent sizes are those of the published one. */
  export interface IPartParams {
    /** Outside width along `X`, metres. */
    readonly width?: PartMeasure;

    /** Outside height, metres. */
    readonly height?: PartMeasure;

    /** Outside depth along `Z`, metres. */
    readonly depth?: PartMeasure;

    /** Leaves out the four corner grips where `false`. */
    readonly handHolds?: boolean;

    /**
     * Mass, kilograms. Absent, the published crate has its own mass and any other one weighs
     * by its ribbed walls.
     */
    readonly kg?: number;
  }

  /**
   * Declare an open crate standing on the origin.
   *
   * It has `rest`, `inside`, `mouth` and, under its side rims, the four grips of
   * {@link Affordance}.
   *
   * @param params What differs from the published crate.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const { width, height, depth, mass } = SCENIC_CONTAINER_BANDS.moldedCrate;
    return declareMoldedCratePart(params, {
      width: width.value,
      height: height.value,
      depth: depth.value,
      mass: mass.value,
    });
  }
}
