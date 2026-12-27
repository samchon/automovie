import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareEarbudCasePart } from "../../../internal/device-forms/declareEarbudCasePart";
import { declareEarbudPart } from "../../../internal/device-forms/declareEarbudPart";
import { EARBUDS_BUILDS } from "../../../internal/earbuds/EARBUDS_BUILDS";
import { EARBUDS_COLORS } from "../../../internal/earbuds/EARBUDS_COLORS";
import { EARBUDS_UNITS } from "../../../internal/earbuds/EARBUDS_UNITS";
import { createEarbud } from "../../../internal/earbuds/createEarbud";
import { createEarbudCase } from "../../../internal/earbuds/createEarbudCase";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a stemmed earbud and its flip-lid charging case. */
export namespace AutoMovieArchetypeEarbuds {
  /**
   * Declare one bud standing on its stem, or the charging case standing on its
   * base with the lid hinged at the back.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeEarbuds.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeEarbuds.Affordance,
    AutoMovieArchetypeEarbuds.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel<Affordance, Dimension>(
      own.kind === "earbud"
        ? createEarbud(own, seed)
        : createEarbudCase(own, seed),
      detail,
      PROP_DETAILS.earbuds,
    );
  }

  /**
   * One bud or the charging case as a composable part, at the sizes of {@link REFERENCE}
   * where the author states no other.
   *
   * The places have the names of {@link Affordance}. A bud stands on its port `base`, and the
   * case has the ports `leftPocket` and `rightPocket` on its floor, where a bud is fixed. A
   * reference mass holds for the reference sizes, and any other thing weighs by its matter
   * unless `kg` states it.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    return params.kind === "earbud"
      ? declareEarbudPart(params, REFERENCE.earbud, {
          ...BUILDS.earbud,
          ...params.build,
        })
      : declareEarbudCasePart(params, REFERENCE.chargingCase, {
          ...BUILDS.chargingCase,
          ...params.build,
        });
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** A bud and what differs from {@link REFERENCE} and {@link BUILDS}. */
  export interface IBudPartParams
    extends Readonly<Partial<Record<Exclude<BudDimension, "mass">, PartMeasure>>> {
    readonly kind: "earbud";

    /** The ear that wears it, `left` when absent. */
    readonly side?: "left" | "right";
    readonly build?: Readonly<Partial<IBudBuild>>;

    /** Mass of the bud, kilograms. */
    readonly kg?: number;
  }

  /** A charging case and what differs from {@link REFERENCE} and {@link BUILDS}. */
  export interface ICasePartParams
    extends Readonly<Partial<Record<Exclude<CaseDimension, "mass">, PartMeasure>>> {
    readonly kind: "chargingCase";
    readonly build?: Readonly<Partial<ICaseBuild>>;

    /** Mass of the empty case, kilograms. */
    readonly kg?: number;
  }

  /** The parameters of either kind as a part. */
  export type IPartParams = IBudPartParams | ICasePartParams;

  /** One bud, or the case that holds the pair. */
  export type Kind = "earbud" | "chargingCase";

  /**
   * Places and controls:
   *
   * - `stemGrip`: a bud's pinch on the stem.
   * - `wear`: the face of the ear tip, toward the ear.
   * - `touchPush`: a bud's outer face, tapped to pause.
   * - `caseGrip`: a case's pinch across its depth, from below.
   * - `lid`: a case's flip hinge at the back.
   * - `lidPush`: the front of the lid, where a thumb pushes it open and shut.
   * - `leftMouth`, `rightMouth`: the mouths of a case's two bud pockets, facing up,
   *   as deep as the pocket. A bud stands in one on its stem.
   */
  export type Affordance =
    | "stemGrip"
    | "wear"
    | "touchPush"
    | "caseGrip"
    | "lid"
    | "lidPush"
    | "leftMouth"
    | "rightMouth";

  /** A bud's dimensions, metres except `mass` in kilograms. */
  export type BudDimension =
    | "headDiameter"
    | "tipDiameter"
    | "stemDiameter"
    | "stemLength"
    | "mass";

  /**
   * A case's dimensions, metres except `lidAngle` in degrees and `mass` in
   * kilograms. `slotDiameter` is a pocket's width from front to back; a pocket is
   * 1.6 times as long from side to side, for the ear tip.
   */
  export type CaseDimension =
    | "caseWidth"
    | "caseHeight"
    | "caseDepth"
    | "lidHeight"
    | "slotDiameter"
    | "lidAngle"
    | "mass";

  /** Every measurement of either kind. */
  export type Dimension = BudDimension | CaseDimension;

  /** A bud's parameters. */
  export interface IEarbudParams extends Record<BudDimension, number> {
    /** Selects one bud. */
    kind: "earbud";

    /** The ear that wears it. */
    side: "left" | "right";

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `earbud`. */
    id?: string;

    /** What the bud is made to, over {@link BUILDS}. */
    build?: Partial<IBudBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<BudColored, string>>>;
  }

  /** A charging case's parameters. */
  export interface ICaseParams extends Record<CaseDimension, number> {
    /** Selects the case. */
    kind: "chargingCase";

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `earbudCase`. */
    id?: string;

    /** What the case is made to, over {@link BUILDS}. */
    build?: Partial<ICaseBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<CaseColored, string>>>;
  }

  /** How a bud is made, in shares of its head's and its tip's radius. */
  export interface IBudBuild {
    /** How deep the stem's end lies in the head. */
    neck: number;

    /** The soft ear tip. */
    tip: ITip;
  }

  /** An ear tip. */
  export interface ITip {
    /** Half its depth toward the ear. */
    depth: number;

    /** Distance of its middle from the head's surface. */
    seat: number;

    /** Its weight by volume beside the head: a soft hollow tip. */
    density: number;
  }

  /** How a case is made. */
  export interface ICaseBuild {
    /** Thickness of the shell, of the lid's height. */
    wall: number;

    /** Half the length of a pocket, of its width: the ear tip lies in it. */
    pocket: number;

    /** The bevelled corners, of the depth. */
    corner: number;

    /** The bevel of the hollow inside, of the one outside. */
    innerCorner: number;
  }

  /** The build of each kind. */
  export interface IBuilds {
    earbud: IBudBuild;
    chargingCase: ICaseBuild;
  }

  /** The builds whose author states none; the sizes are estimates. */
  export const BUILDS: Readonly<IBuilds> = EARBUDS_BUILDS;

  /**
   * What of a bud has a color of its own:
   *
   * - `shell`: the head and the stem.
   * - `tip`: the ear tip.
   */
  export type BudColored = "shell" | "tip";

  /**
   * What of a charging case has a color of its own:
   *
   * - `shell`: the case and its lid.
   * - `deck`: the plate with the two pockets.
   */
  export type CaseColored = "shell" | "deck";

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    /** A bud. */
    earbud: Readonly<Record<BudColored, string>>;

    /** A charging case. */
    chargingCase: Readonly<Record<CaseColored, string>>;
  }

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<IColors> = EARBUDS_COLORS;

  /** Parameters of either kind. */
  export type IParams = (IEarbudParams | ICaseParams) &
    AutoMovieArchetypeDetail.IOptions;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    EARBUDS_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { earbud: {}, chargingCase: {} };

  /**
   * One layout of each kind, for display and for callers without a measured
   * specimen. Its sizes are estimates that an author can state over.
   */
  export const REFERENCE: {
    readonly earbud: Omit<
      IEarbudParams,
      "kind" | "location" | "id" | "side" | "build" | "colors"
    >;
    readonly chargingCase: Omit<
      ICaseParams,
      "kind" | "location" | "id" | "build" | "colors"
    >;
  } = {
    earbud: {
      headDiameter: 0.017,
      tipDiameter: 0.01,
      stemDiameter: 0.006,
      stemLength: 0.022,
      mass: 0.005,
    },
    chargingCase: {
      caseWidth: 0.068,
      caseHeight: 0.045,
      caseDepth: 0.025,
      lidHeight: 0.014,
      slotDiameter: 0.018,
      lidAngle: 105,
      mass: 0.045,
    },
  };

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      earbud: true,
      chargingCase: true,
    }),
  } as const;
}
