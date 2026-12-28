import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { CLAMSHELL_BUILD } from "../../../internal/compact-mirror/CLAMSHELL_BUILD";
import { COMPACT_MIRROR_COLORS } from "../../../internal/compact-mirror/COMPACT_MIRROR_COLORS";
import { COMPACT_MIRROR_REFERENCE } from "../../../internal/compact-mirror/COMPACT_MIRROR_REFERENCE";
import { COMPACT_MIRROR_UNITS } from "../../../internal/compact-mirror/COMPACT_MIRROR_UNITS";
import { HAND_MIRROR_BUILD } from "../../../internal/compact-mirror/HAND_MIRROR_BUILD";
import { createClamshellCompact } from "../../../internal/compact-mirror/createClamshellCompact";
import { createHandMirror } from "../../../internal/compact-mirror/createHandMirror";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareCompactMirrorPart } from "../../../internal/household-parts/declareCompactMirrorPart";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a pocket compact mirror and a handled vanity mirror. */
export namespace AutoMovieArchetypeCompactMirror {
  /**
   * Declare a handheld mirror standing on the floor at Y zero.
   *
   * The `clamshellCompact` kind is shut, hinged at its `-Z` edge, its mirror on
   * the inside of the lid. The `handMirror` kind lies on its back, the glass
   * facing up and the handle along `+Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeCompactMirror.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCompactMirror.Affordance,
    AutoMovieArchetypeCompactMirror.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel<Affordance, Dimension>(
      own.kind === "clamshellCompact"
        ? createClamshellCompact(own, seed)
        : createHandMirror(own, seed),
      detail,
      PROP_DETAILS.mirror,
    );
  }

  /**
   * The two kinds of mirror:
   *
   * - `clamshellCompact`: a hinged pocket compact.
   * - `handMirror`: a mirror on a handle.
   */
  export type Kind = "clamshellCompact" | "handMirror";

  /**
   * Places and controls:
   *
   * - `lidHinge`: a compact's lid hinge behind its back edge.
   * - `baseGrip`: a compact's hold across its base from below.
   * - `lidTab`: a compact's tab that lifts the lid.
   * - `grip`: a hand mirror's handle.
   * - `face`: the reflecting surface, `+Y` out of the glass.
   */
  export type Affordance =
    | "lidHinge"
    | "baseGrip"
    | "lidTab"
    | "grip"
    | "face";

  /** The compact's measurements, metres except `mass` in kilograms. */
  export type CompactDimension = "diameter" | "thickness" | "mass";

  /** The hand mirror's measurements, metres except `mass` in kilograms. */
  export type HandMirrorDimension =
    | "diameter"
    | "thickness"
    | "frameWidth"
    | "handleLength"
    | "handleWidth"
    | "handleThickness"
    | "mass";

  /**
   * Every measurement of either kind:
   *
   * - `diameter`: the round case or head.
   * - `thickness`: the shut case or the head.
   * - `frameWidth`: the hand mirror's frame around the glass.
   * - `handleLength`, `handleWidth`, `handleThickness`: the handle.
   * - `mass`: the whole mirror.
   */
  export type Dimension = CompactDimension | HandMirrorDimension;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    COMPACT_MIRROR_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { clamshellCompact: {}, handMirror: {} };

  /** One layout of each kind, sourced as {@link REFERENCE} states. */
  export interface IReference {
    /** One layout of the compact. */
    readonly clamshellCompact: Readonly<Record<CompactDimension, number>>;

    /** One layout of the hand mirror. */
    readonly handMirror: Readonly<Record<HandMirrorDimension, number>>;
  }

  /**
   * One layout for each kind, for display and for callers without a measured
   * specimen. The compact's diameter and thickness are a maker's; every other
   * figure is an estimate. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = COMPACT_MIRROR_REFERENCE;

  /** How a clamshell is made, in shares and degrees. */
  export interface IClamshellBuild {
    /** Chamfer round the case and radius of its knuckles, of the thickness. */
    chamfer: number;

    /** How far the lid opens, degrees. */
    opening: number;

    /** Width of the tab that lifts the lid, of the diameter. */
    tab: number;

    /** How far that tab stands out, of the thickness. */
    tabDepth: number;

    /** How far it reaches into the case's rim, of the radius. */
    tabRoot: number;

    /** Thickness of the pan, of the case's. */
    pan: number;

    /** Thickness of the glass, of the case's. */
    glass: number;

    /** The hinge's three knuckles. */
    knuckle: IKnuckle;
  }

  /** One knuckle, in shares of the case's radius unless stated. */
  export interface IKnuckle {
    width: number;

    /** The space between two of them. */
    play: number;

    /** How far its axis stands behind the case, of the knuckle's own radius. */
    behind: number;

    /** How far its leaf reaches into the case's wall. */
    leaf: number;
  }

  /** How a hand mirror is made, in shares of its head's thickness. */
  export interface IHandMirrorBuild {
    /** Bevel round the frame's edges. */
    bevel: number;

    /** Thickness of the back, on which the glass lies. */
    back: number;

    /** Thickness of the glass. */
    glass: number;
  }

  /** The builds of mirrors whose author states none; the sizes are estimates. */
  export const BUILDS: Readonly<{
    clamshellCompact: IClamshellBuild;
    handMirror: IHandMirrorBuild;
  }> = { clamshellCompact: CLAMSHELL_BUILD, handMirror: HAND_MIRROR_BUILD };

  /**
   * What of a pocket compact has a color of its own:
   *
   * - `case`: the case.
   * - `pan`: the pan.
   * - `glass`: the mirror.
   */
  export type ClamshellColored = "case" | "pan" | "glass";

  /**
   * What of a hand mirror has a color of its own:
   *
   * - `frame`: the frame, the back and the handle.
   * - `glass`: the mirror.
   */
  export type HandMirrorColored = "frame" | "glass";

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    /** A pocket compact. */
    clamshellCompact: Readonly<Record<ClamshellColored, string>>;

    /** A hand mirror. */
    handMirror: Readonly<Record<HandMirrorColored, string>>;
  }

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<IColors> = COMPACT_MIRROR_COLORS;

  /** Either kind's parameters. */
  export type IParams = (ICompactParams | IHandMirrorParams) &
    AutoMovieArchetypeDetail.IOptions;

  /** The pocket compact's parameters. */
  export interface ICompactParams extends Record<CompactDimension, number> {
    /** Selects the pocket compact. */
    kind: "clamshellCompact";

    /** What the compact is made to, over {@link BUILDS}. */
    build?: Partial<IClamshellBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<ClamshellColored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `compactMirror`. */
    id?: string;
  }

  /** The hand mirror's parameters. */
  export interface IHandMirrorParams extends Record<
    HandMirrorDimension,
    number
  > {
    /** Selects the hand mirror. */
    kind: "handMirror";

    /** What the mirror is made to, over {@link BUILDS}. */
    build?: Partial<IHandMirrorBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<HandMirrorColored, string>>>;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `compactMirror`. */
    id?: string;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      clamshellCompact: true,
      handMirror: true,
    }),
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Build, sizes and mass of a pocket compact. */
  export interface ICompactPartParams
    extends Readonly<Partial<Record<Exclude<CompactDimension, "mass">, PartMeasure>>> {
    /** Selects the pocket compact, also when absent. */
    readonly kind?: "clamshellCompact";

    /** What the compact is made to, over {@link BUILDS}. */
    readonly build?: Readonly<Partial<IClamshellBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<ClamshellColored, string>>>;

    /** Mass, kilograms. Absent, the compact of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** Build, sizes and mass of a hand mirror. */
  export interface IHandMirrorPartParams
    extends Readonly<
      Partial<Record<Exclude<HandMirrorDimension, "mass">, PartMeasure>>
    > {
    /** Selects the hand mirror. */
    readonly kind: "handMirror";

    /** What the mirror is made to, over {@link BUILDS}. */
    readonly build?: Readonly<Partial<IHandMirrorBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<HandMirrorColored, string>>>;

    /** Mass, kilograms. Absent, the mirror of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** What either mirror is made of as a part. */
  export type IPartParams = ICompactPartParams | IHandMirrorPartParams;

  /**
   * Declare a mirror that lies on the origin.
   *
   * - `clamshellCompact`: shut, with `lidHinge` behind its `-Z` edge, `baseGrip` under the
   *   base, `lidTab` in front and the mirror's `face` inside the lid.
   * - `handMirror`: on its back, its `face` up and its `grip` along `+Z`.
   *
   * @param params The kind and what differs from {@link REFERENCE} and {@link BUILDS}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCompactMirrorPart(params, REFERENCE, BUILDS);
  }
}
