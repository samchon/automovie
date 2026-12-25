import type { IRegionContactFaceEvidence } from "./IRegionContactFaceEvidence";
import type { IRegionContactPair } from "./IRegionContactPair";

/** The contacts of one pose between the regions of a mesh. */
export interface IRegionContactMeasurement {
  /**
   * Every region pair that crosses or is in contact, ordered by the lower
   * region number, then the higher.
   */
  pairs: IRegionContactPair[];

  /** Wall-clock time the measurement took, milliseconds. */
  milliseconds: number;

  /** Read local edge evidence while the measured position buffer is immutable. */
  inspect(triangle: number): IRegionContactFaceEvidence;
}
