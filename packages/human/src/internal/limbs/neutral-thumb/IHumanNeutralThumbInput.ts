import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IHumanNeutralThumbLandmarks } from "./IHumanNeutralThumbLandmarks";
import type { IHumanNeutralThumbParams } from "./IHumanNeutralThumbParams";

/**
 * Specimen-agnostic input bundle for solving the CMC neutral thumb rotation
 * directly on continuous thumb and hand conic-loft skins.
 */
export interface IHumanNeutralThumbInput {
  /** Placed thumb conic-loft family at its reference CMC rotation with distal hinges straight. */
  readonly thumbFamily: IAutoMovieHumanConicLoft.IFamily;
  /** Placed hand conic-loft family in the same pose frame. */
  readonly handFamily: IAutoMovieHumanConicLoft.IFamily;
  /** Placed hand segment frame. */
  readonly handFrame: IAutoMovieHumanSegmentFrame;
  /** Placed thumb metacarpal segment frame at reference rotation. */
  readonly thumbFrame: IAutoMovieHumanSegmentFrame;
  /** World anatomical landmarks defining the thumb and index metacarpal axes. */
  readonly landmarks: IHumanNeutralThumbLandmarks;
  /** Station sampling pitch along the thumb and hand surfaces, mm (`> 0`). */
  readonly layerPitchMm: number;
  /** Injectable solver tolerances and clearance law parameters. */
  readonly params: IHumanNeutralThumbParams;
}
