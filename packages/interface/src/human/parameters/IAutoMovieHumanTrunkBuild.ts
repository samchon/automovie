import type { IAutoMovieLoftContract } from "../../construction/assembly/IAutoMovieLoftContract";
import type { IAutoMovieLoftRelief } from "../../construction/assembly/IAutoMovieLoftRelief";
import type { IAutoMovieConstructionView } from "../../construction/chart/IAutoMovieConstructionView";
import type { IAutoMovieViewPart } from "../../construction/chart/IAutoMovieViewPart";
import type { IAutoMovieGeometryError } from "../../errors/IAutoMovieGeometryError";
import type { IAutoMovieResult } from "../../errors/IAutoMovieResult";
import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieHumanMassPart } from "../anthropometry/IAutoMovieHumanMassPart";
import type { IAutoMovieHumanBodyTree } from "../body/IAutoMovieHumanBodyTree";
import type { IAutoMovieHumanTrunkViewPart } from "../body/IAutoMovieHumanTrunkViewPart";
import type { IAutoMovieHumanTrunkViews } from "../body/IAutoMovieHumanTrunkViews";
import type { IAutoMovieHumanNamedSource } from "../construction/IAutoMovieHumanNamedSource";
import type { IAutoMovieHumanSourceDefinition } from "../construction/IAutoMovieHumanSourceDefinition";
import type {
  IAutoMovieHumanTrunkBuildWithHeadHeadValue,
} from "../head/IAutoMovieHumanTrunkBuildWithHeadHeadValue";
import type { IAutoMovieHumanTrunkLegs } from "../limb/IAutoMovieHumanTrunkLegs";
import type { IAutoMovieHumanTrunkSectionFamily } from "../lofting/IAutoMovieHumanTrunkSectionFamily";

/**
 * Type contracts exchanged by AutoMovieHumanTrunkBuild; runtime evaluation
 * remains in Human.
 */
export namespace IAutoMovieHumanTrunkBuild {
  /** What the build reads. */
  export interface IInput {
    /**
     * Same original leg definitions consumed by production lofts, before either
     * tape pass builds its parent contact.
     */
    legs?: Record<"left" | "right", IAutoMovieHumanSourceDefinition>;
    /**
     * Same regional factory publishes each trial/final leg against that exact
     * parent; no independent hip estimate.
     */
    bindLeg?: IAutoMovieHumanTrunkLegs.IInput["bindLeg"];
    /** The base's views (`AutoMovieHumanTrunkViews.of`). */
    views: IAutoMovieHumanTrunkViews;

    /**
     * Retained upper scalar support on the head axis. The shared-neck part
     * excludes its exterior domain above the regular connection.
     */
    top?: IAutoMovieHumanTrunkViewPart.ITop;

    /**
     * The tapes that wrap the merged skin, mm: the chest over the breasts, the
     * hip over the gluteal masses.
     */
    tapes: IInputTapes;

    /** The breasts' law, or null where the amplitude leaves none. */
    breast: IMassLaw | null;

    /**
     * The seat on the base trunk and each leg as one setback field, or null
     * where the person has none.
     */
    seat: ISeat | null;
  }

  /**
   * The seat's relief on a base part, read from the part's own base points,
   * or null where the part meets none of it.
   */
  export type ISeat = (
    name: string,
    part: IAutoMovieViewPart,
  ) => IAutoMovieResult<IAutoMovieLoftRelief | null, IAutoMovieGeometryError, null>;

  /** The tapes object of {@link IInput}. */
  export interface IInputTapes {
    /**
     * Closed merged-skin chest tape over the breasts, calibration
     * millimetres.
     */
    chest: number;
    /**
     * Closed merged-skin hip tape over the seat, calibration millimetres.
     */
    hip: number;
  }

  /** A mass's law on the left side, in calibration mm. */
  export interface IMassLaw {
    /**
     * Declared AP skin apex on the left, calibration mm; its height and
     * transverse place must not move during wall placement.
     */
    target: AutoMovieVector3Tuple;

    /** The up direction of its footprint. */
    up: AutoMovieVector3Tuple;

    /** Footprint edges at the base, along up, lateral, down and medial, mm. */
    footprint: [number, number, number, number];

    /**
     * Profile: shares of the amplitude with the shares of the edges left there,
     * as `AutoMovieHumanMassPart`.
     */
    profile: IAutoMovieHumanMassPart.IInput["profile"];

    /** Sourced conic shoulder of its sections. */
    shoulder: number;

    /**
     * Declared geometric join radius, mm; the current interim caller derives
     * operational softness from sampling pitch, not fat thickness.
     */
    fold: number;
  }

  /** What the build publishes. */
  export interface IOutput {
    /** Common original measurement planes consumed by both preparation passes. */
    sections: ReadonlyMap<string, IAutoMovieHumanTrunkSectionFamily.IPlane>;
    /** The base's view node, or null when it cannot be lofted. */
    trunk: IAutoMovieConstructionView | null;

    /** Each mass's fold onto the base, for the body's tree. */
    masses: IAutoMovieHumanBodyTree.IFold[];

    /**
     * The seat's reliefs on each leg, for the same legs' production parts;
     * the trunk's ride on its own source.
     */
    legReliefs: Record<"left" | "right", IAutoMovieLoftRelief[]>;

    /** Every broken premise. */
    diagnostics: IAutoMovieLoftContract.IDiagnostic[];

    /**
     * Actual builder results in production order, including both tape passes
     * and failed admissions.
     */
    sources: IAutoMovieHumanNamedSource[];
  }

  /**
   * The head argument of AutoMovieHumanTrunkBuild.withHead. Preserve the
   * existing upper scalar support from the canonical head axis; the regular
   * shared connection excludes that support's dome from the loft domain.
   */
  export type IWithHeadHead =
    | IAutoMovieHumanTrunkBuildWithHeadHeadValue
    | undefined;
}
