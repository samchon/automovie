import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionPortLoop,
  IAutoMovieHumanConicLoft,
  IAutoMovieLoftRelief,
  IAutoMovieViewPart,
} from "@automovie/interface";

import type { IHumanBreastAttachmentParams } from "../../trunk-connections/breast-projection/IHumanBreastAttachmentParams";
import type { IHumanBreastProjectionAssembly } from "../../trunk-connections/breast-projection/IHumanBreastProjectionAssembly";
import type { IHumanBreastProjectionParams } from "../../trunk-connections/breast-projection/IHumanBreastProjectionParams";
import { buildHumanBreastProjectionReliefs } from "../../trunk-connections/breast-projection/buildHumanBreastProjectionReliefs";
import { computeHumanBreastProjectionShift } from "../../trunk-connections/breast-projection/computeHumanBreastProjectionShift";
import { placeHumanBreastMound } from "../../trunk-connections/breast-projection/placeHumanBreastMound";
import { planHumanBreastAttachment } from "../../trunk-connections/breast-projection/planHumanBreastAttachment";
import { prepareHumanBreastProjection } from "../../trunk-connections/breast-projection/prepareHumanBreastProjection";
import { HUMAN_F1_BREAST_PROJECTION_PARAMS } from "./HUMAN_F1_BREAST_PROJECTION_PARAMS";

/**
 * Bilateral breast projection scaling and mammary attachment load sharing,
 * delegating to the general parameterized builders with the F1 specimen preset
 * (`HUMAN_F1_BREAST_PROJECTION_PARAMS`) as the default argument.
 */
export namespace AutoMovieHumanF1BreastProjection {
  /**
   * How far outside the port loop the trunk's move fades, as a share of the
   * loop's own radius at each clock: 28 mm along the station on F1.
   */
  export const MARGIN: number = HUMAN_F1_BREAST_PROJECTION_PARAMS.margin;

  /**
   * One side's unit field: the relief at `lambda - 1 = 1`, in the reference
   * frame, and the path station of the chest wall's foot.
   */
  export interface IPrepared {
    /** Breast path station of the chest wall's foot, mm from its first centre. */
    origin: number;
    /** Height over the foot of the loop's first column anchor, mm. */
    anchor: number;
    /** Bilateral trunk unit-change reliefs (+Z side and its median-plane mirror). */
    nets: IAutoMovieLoftRelief[];
  }

  /**
   * Read the chest wall's foot and the trunk's unit field once from the
   * original sources using injected parameters (defaulting to F1 preset).
   */
  export function prepare<Assembly extends IHumanBreastProjectionAssembly>(
    original: Assembly,
    originals: ReadonlyMap<string, IAutoMovieViewPart>,
    params: Pick<
      IHumanBreastProjectionParams,
      "margin" | "netStationMm" | "netPhaseRad"
    > = HUMAN_F1_BREAST_PROJECTION_PARAMS,
  ): IPrepared {
    return prepareHumanBreastProjection(original, originals, params);
  }

  /**
   * The trunk's reliefs at a person's projection scale ratio `lambda`.
   */
  export function reliefs(
    prepared: IPrepared,
    lambda: number,
    axis: AutoMovieVector3Tuple,
  ): IAutoMovieLoftRelief[] {
    return buildHumanBreastProjectionReliefs(prepared, lambda, axis);
  }

  /**
   * Distribute measured chord changes across the two owners. If the source
   * refuses a chord, leave the wall in place and retain the geometry findings.
   */
  export function attachment(
    original: IAttachment,
    current: IAttachment,
    underbust: number,
    params: Pick<
      IHumanBreastProjectionParams,
      "margin" | "netStationMm" | "netPhaseRad" | "attachment"
    > = HUMAN_F1_BREAST_PROJECTION_PARAMS,
  ): ReturnType<typeof planHumanBreastAttachment> {
    return planHumanBreastAttachment(
      original,
      current,
      underbust,
      params,
    );
  }

  /** Carry the native mound, including its sampled and reflected sources. */
  export function place(
    family: IAutoMovieHumanConicLoft.IFamily,
    rail: number,
    advance: number,
    params: Pick<
      IHumanBreastAttachmentParams,
      "proximalTaperShare" | "proximalPitchMm"
    > = HUMAN_F1_BREAST_PROJECTION_PARAMS.attachment,
  ): IAutoMovieHumanConicLoft.IFamily {
    return placeHumanBreastMound(family, rail, advance, params);
  }

  /** The measured chest and mound sources at one mammary port. */
  export interface IAttachment {
    /** Actual conic source of the chest. */
    trunk: IAutoMovieViewPart;
    /** Actual conic source of the left mound. */
    breast: IAutoMovieViewPart;
    /** Host loop in the trunk's station and phase chart. */
    loop: IAutoMovieConstructionPortLoop;
    /** Distance from the breast's first station to its rail, millimetres. */
    rail: number;
  }

  /**
   * The world shift the breast's own scale takes, so the root law's move at its
   * anchor does not carry the trunk's relief a second time.
   */
  export function shift(
    prepared: IPrepared,
    lambda: number,
    axis: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return computeHumanBreastProjectionShift(prepared, lambda, axis);
  }
}
