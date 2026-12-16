import type {
  IAutoMovieConstructionBandProfile,
  IAutoMovieHumanF1,
} from "@automovie/interface";

import type { IHumanDigitNailsParams } from "../../limbs/nails/IHumanDigitNailsParams";
import type { IHumanBreastFanFillParams } from "../../trunk-connections/breast-projection/IHumanBreastFanFillParams";
import type { IHumanCrotchSplitParams } from "../../trunk-connections/crotch-split/IHumanCrotchSplitParams";
import type { IHumanNosePortRetreatParams } from "../port-loop/IHumanNosePortRetreatParams";
import type { IHumanHeadConstruction } from "../../head/construction/IHumanHeadConstruction";

/**
 * Injectable construction, connection, and tessellation parameter structure
 * governing full-body skin assembly.
 *
 * Separating these parameters into an injectable record ensures every
 * construction operator, tessellation refinement rule, and band/port builder
 * remains specimen-agnostic while documenting the exact basis (`Source`,
 * `Derived`, `Own`, `ESTIMATE`) of each preset value.
 */
export interface IHumanBodyConstructionParams {
  /** Ocular and oral geometry used throughout this generation. */
  readonly head: IHumanHeadConstruction;

  /** Crotch split seam profile (`Source` HM08 topology; `Own` depths), outer thigh host-cut peak rise, and groin/thigh banding (`ESTIMATE`). */
  readonly crotch: IHumanCrotchSplitParams;
  /** Distal segment, plate proportions and skin fitting controls for each nail. */
  readonly nails: IHumanDigitNailsParams;
  /** Base layer spacing and localized refinement windows (`ESTIMATE` tessellation controls). */
  readonly sampling: {
    readonly layerMm: number;
    readonly webLayerMm: number;
    readonly groinStationMm: number;
    readonly groinLayerMm: number;
    readonly crownStationMm: number;
    readonly trunkFaceLayers: readonly (readonly [number, number, number])[];
    readonly trunkPhaseRad: number;
    readonly netLayerRows: Readonly<Record<string, number>>;
    readonly nosePhaseRad: number;
    readonly digitLayerMm: number;
    readonly digitTurnRad: number;
    readonly digitPitchMm: number;
    readonly fingerBlendShare: number;
    readonly phaseTurnRad: { readonly arm?: number; readonly leg?: number };
    readonly breastLayerMm: number;
    readonly breastPitchMm: number;
    readonly fold: {
      readonly sagitta: number;
      readonly least: number;
      readonly phases: number;
      readonly turn: number;
      readonly fine: number;
      readonly creases: readonly {
        readonly family: string;
        readonly stations: readonly [number, number];
      }[];
    };
  };
  /** Continuation and port band parameters (`Own` / `ESTIMATE`). */
  readonly bands: {
    readonly defaultBand: { readonly count: number; readonly rows: number };
    readonly thighColumns: number;
    readonly shoulderColumns: number;
    readonly noseColumns: number;
    readonly railMm: IAutoMovieHumanF1.IRailMm;
    readonly wrist: {
      readonly railMm: number;
      readonly count: number;
      readonly rows: number;
    };
    readonly earPort: {
      readonly rail: number;
      readonly columns: number;
      readonly rows: number;
    };
    readonly armRoot?: {
      readonly columns: number;
      readonly rows: number;
    };
    readonly digitRoot?: {
      readonly finger: { readonly columns: number; readonly rows: number };
      readonly toe: { readonly columns: number; readonly rows: number };
    };
    readonly eyelidPort?: {
      readonly columns: number;
      readonly rows: number;
    };
    readonly mouthPort?: {
      readonly columns: number;
      readonly rowStepMm: number;
      readonly collarMm: readonly number[];
    };
    readonly shoulderContactPortMarginMm: number;
    readonly breastFanFill: IHumanBreastFanFillParams;
    readonly noseProfiles: readonly IAutoMovieConstructionBandProfile[];
    readonly nosePortRetreat: IHumanNosePortRetreatParams;
  };
  /** Nostril cutter retraction, flare relaxation, and G2 diff blend parameters (`Own` / `ESTIMATE`). */
  readonly nostril: {
    readonly rimMm: number;
    readonly drawInMm: number;
    readonly maxLeadShare: number;
    readonly layerMm: number;
    readonly mouthStationMm: number;
    readonly spreadMm: number;
    readonly blend: { readonly count: number; readonly rows: number };
    readonly searchSeed: {
      readonly phase: number;
      readonly from: number;
      readonly to: number;
    };
    readonly tolerance: number;
    readonly grazing: number;
  };
  /** Legacy non-native pose port-loop margins (`Own` / `ESTIMATE`). */
  readonly legacyPorts: {
    readonly armscyeMarginMm: number;
    readonly armpitDropMm: number;
    readonly armpitRoundMm: number;
    readonly armpitSinkMm: number;
    readonly breastChestMm: readonly number[];
    readonly noseMarginMm: number;
    readonly noseSubnasalMm: number;
  };
}
