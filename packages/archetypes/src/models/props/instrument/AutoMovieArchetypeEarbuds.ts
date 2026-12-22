import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { EARBUDS_UNITS } from "../../../internal/earbuds/EARBUDS_UNITS";
import { createEarbud } from "../../../internal/earbuds/createEarbud";
import { createEarbudCase } from "../../../internal/earbuds/createEarbudCase";

/** Declares a stemmed earbud and its flip-lid charging case. */
export namespace AutoMovieArchetypeEarbuds {
  /**
   * Declare one bud standing on its stem, or the charging case standing on its
   * base with the lid hinged at the back.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeEarbuds.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeEarbuds.Affordance,
    AutoMovieArchetypeEarbuds.Dimension
  > {
    return params.kind === "earbud"
      ? createEarbud(params, seed)
      : createEarbudCase(params, seed);
  }

  /** One bud, or the case that holds the pair. */
  export type Kind = "earbud" | "chargingCase";

  /**
   * Places and controls:
   *
   * - `stemGrip`: a bud's pinch on the stem.
   * - `earWear`: the face of the ear tip, toward the ear.
   * - `touchTap`: a bud's outer face, tapped to pause.
   * - `caseGrip`: a case's pinch across its depth, from below.
   * - `lid`: a case's flip hinge at the back.
   * - `lidPad`: the front of the lid, where a thumb pushes it open and shut.
   * - `leftSlot`, `rightSlot`: the mouths of a case's two bud pockets, facing up,
   *   as deep as the pocket. A bud stands in one on its stem.
   */
  export type Affordance =
    | "stemGrip"
    | "earWear"
    | "touchTap"
    | "caseGrip"
    | "lid"
    | "lidPad"
    | "leftSlot"
    | "rightSlot";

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
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `earbud`. */
    id?: string;
  }

  /** A charging case's parameters. */
  export interface ICaseParams extends Record<CaseDimension, number> {
    /** Selects the case. */
    kind: "chargingCase";

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `earbudCase`. */
    id?: string;
  }

  /** Parameters of either kind. */
  export type IParams = IEarbudParams | ICaseParams;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    EARBUDS_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { earbud: {}, chargingCase: {} };

  /**
   * One authored layout of each kind, for display and for callers without a
   * measured specimen. No product was measured for it.
   */
  export const REFERENCE: {
    readonly earbud: Omit<IEarbudParams, "kind" | "location" | "id" | "side">;
    readonly chargingCase: Omit<ICaseParams, "kind" | "location" | "id">;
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
}
