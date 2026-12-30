import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { HAND_FAN_BUILDS } from "../../../internal/hand-fan/HAND_FAN_BUILDS";
import { HAND_FAN_COLORS } from "../../../internal/hand-fan/HAND_FAN_COLORS";
import { HAND_FAN_DRESS } from "../../../internal/hand-fan/HAND_FAN_DRESS";
import { HAND_FAN_UNITS } from "../../../internal/hand-fan/HAND_FAN_UNITS";
import { createFoldingFan } from "../../../internal/hand-fan/createFoldingFan";
import { createPaddleFan } from "../../../internal/hand-fan/createPaddleFan";
import { drawFanBlades } from "../../../internal/hand-fan/drawFanBlades";
import { declareFoldingFanPart } from "../../../internal/hand-prop-parts/declareFoldingFanPart";
import { declarePaddleFanPart } from "../../../internal/hand-prop-parts/declarePaddleFanPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a folding fan and a rigid paddle fan. */
export namespace AutoMovieArchetypeHandFan {
  /**
   * Declare a hand fan standing upright in the XY plane, facing `+Z`.
   *
   * The `folding` kind is a fan of `ribs` thin wooden blades stacked on a rivet,
   * closed at rest; the `spread` hinge opens the last blade by up to `openAngle`
   * toward `-X` and every blade between follows in its share. Blades that are
   * wide enough at the tip overlap when the fan is open. The `paddle` kind is a
   * round blade above a handle. Use `detail: "high"` to show the pierced blades and
   * the rivet's heads, or the turned handle and the bound rim.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHandFan.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHandFan.Affordance,
    AutoMovieArchetypeHandFan.Dimension
  > {
    const { detail, ...own } = params;
    return own.kind === "folding"
      ? dressModel(createFoldingFan(own, seed), detail, HAND_FAN_DRESS, () =>
          drawFanBlades(own),
        )
      : dressModel(createPaddleFan(own, seed), detail, HAND_FAN_DRESS);
  }

  /**
   * A fan as a composable part, the folding one of {@link REFERENCE} where the author states
   * no other.
   *
   * It stands as {@link create} stands it and has the same places and controls. The reference
   * mass holds for the reference sizes, and any other fan weighs by its matter unless `kg`
   * states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return params.kind === "paddle"
      ? declarePaddleFanPart(params, REFERENCE.paddle)
      : declareFoldingFanPart(params, REFERENCE.folding);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the reference fan of either kind. */
  export type IPartParams = IFoldingPartParams | IPaddlePartParams;

  /** What differs from the reference folding fan, metres and degrees. */
  export interface IFoldingPartParams
    extends Readonly<
      Partial<
        Record<
          "radius" | "ribWidth" | "leafWidth" | "thickness" | "openAngle" | "stickLength",
          PartMeasure
        >
      >
    > {
    /** Selects the folding fan. */
    readonly kind?: "folding";

    /**
     * Number of blades, the two guards included.
     *
     * @type uint32
     * @minimum 2
     */
    readonly ribs?: number;

    /** What the fan is made to, over {@link BUILDS}. */
    readonly build?: Readonly<Partial<IFoldingBuild>>;

    /** Mass of the whole fan, kilograms. */
    readonly kg?: number;
  }

  /** What differs from the reference paddle fan, metres. */
  export interface IPaddlePartParams
    extends Readonly<
      Partial<
        Record<"handleLength" | "handleDiameter" | "bladeRadius" | "thickness", PartMeasure>
      >
    > {
    /** Selects the paddle fan. */
    readonly kind: "paddle";

    /** What the fan is made to, over {@link BUILDS}. */
    readonly build?: Readonly<Partial<IPaddleBuild>>;

    /** Mass of the whole fan, kilograms. */
    readonly kg?: number;
  }

  /** The two forms of a fan. */
  export type Kind = "folding" | "paddle";

  /**
   * Places and controls:
   *
   * - `grip`: the pinch across the stacked sticks from the first guard's free
   *   side, or the power grasp of the handle.
   * - `tip`: the pinch on the outer edge, of the last blade or of the paddle's
   *   top.
   * - `face`: the plane that moves air, facing `+Z`; in an open fan it stands on
   *   the middle blade.
   * - `spread`: the folding kind's opening hinge, which the blades between
   *   follow as `rib1` and up.
   */
  export type Affordance = "grip" | "tip" | "face" | "spread" | `rib${number}`;

  /**
   * The folding fan's `radius` from the rivet to a blade's tip, a blade's
   * `ribWidth` at the stick, `leafWidth` at the tip and `thickness`, the
   * `stickLength` from the rivet to where a blade widens, and the `openAngle` in
   * degrees; the paddle's `handleLength`, `handleDiameter`,
   * `bladeRadius` and `thickness`. Lengths are in metres and `mass` in
   * kilograms.
   */
  export type Dimension =
    | "ribs"
    | "radius"
    | "ribWidth"
    | "leafWidth"
    | "thickness"
    | "openAngle"
    | "stickLength"
    | "handleLength"
    | "handleDiameter"
    | "bladeRadius"
    | "mass";

  /** What of a fan has a colour of its own. */
  export type Colored = keyof typeof HAND_FAN_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = HAND_FAN_COLORS;

  /** How a folding fan is made. */
  export interface IFoldingBuild {
    /** Radius of the rivet, of the blade's round foot. */
    rivet: number;

    /** Where a blade has its full width, of the fan's radius. */
    shoulder: number;

    /** Where the round of a blade's tip begins, degrees above its shoulder. */
    corner: number;
  }

  /** How a paddle fan is made. */
  export interface IPaddleBuild {
    /** The spine that runs from the handle up the blade. */
    spine: ISpine;
  }

  /** The spine of a paddle fan. */
  export interface ISpine {
    /** Its length, of the blade's radius. */
    length: number;

    /** Its width, of the handle's diameter. */
    width: number;

    /** Its depth, of the blade's thickness. */
    depth: number;
  }

  /** The build of each kind. */
  export interface IBuilds {
    /** A folding fan. */
    folding: IFoldingBuild;

    /** A paddle fan. */
    paddle: IPaddleBuild;
  }

  /** The builds of fans whose author states none; all of it is an estimate. */
  export const BUILDS: Readonly<IBuilds> = HAND_FAN_BUILDS;

  /** The folding fan's parameters. */
  export interface IFoldingParams
    extends Record<
      | "radius"
      | "ribWidth"
      | "leafWidth"
      | "thickness"
      | "openAngle"
      | "mass",
      number
    >, AutoMovieArchetypeDetail.IOptions {
    /** Selects the folding fan. */
    kind: "folding";

    /** What the fan is made to, over {@link BUILDS}. */
    build?: Partial<IFoldingBuild>;

    /**
     * Number of blades, the two guards included.
     *
     * @type uint32
     * @minimum 2
     */
    ribs: number;
    /** From the rivet to where a blade widens; 0.4 of `radius` when left out. */
    stickLength?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `handFan`. */
    id?: string;
  }

  /** The paddle fan's parameters. */
  export interface IPaddleParams
    extends Record<
      "handleLength" | "handleDiameter" | "bladeRadius" | "thickness" | "mass",
      number
    >, AutoMovieArchetypeDetail.IOptions {
    /** Selects the paddle fan. */
    kind: "paddle";

    /** What the fan is made to, over {@link BUILDS}. */
    build?: Partial<IPaddleBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `handFan`. */
    id?: string;
  }

  /** Parameters of either kind. */
  export type IParams = IFoldingParams | IPaddleParams;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAND_FAN_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { folding: {}, paddle: {} };

  /**
   * One layout of each kind, for display and for callers without a measured
   * fan. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: {
    readonly folding: Omit<IFoldingParams, "kind" | "location" | "id">;
    readonly paddle: Omit<IPaddleParams, "kind" | "location" | "id">;
  } = {
    folding: {
      ribs: 21,
      radius: 0.23,
      ribWidth: 0.014,
      leafWidth: 0.036,
      thickness: 0.001,
      openAngle: 150,
      mass: 0.05,
    },
    paddle: {
      handleLength: 0.12,
      handleDiameter: 0.018,
      bladeRadius: 0.11,
      thickness: 0.003,
      mass: 0.06,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      folding: true,
      paddle: true,
    }),
  } as const;
}
