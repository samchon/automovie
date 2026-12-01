import type { IAutoMovieCameraInspection } from "./IAutoMovieCameraInspection";

/** Occlusion evidenced by witness samples. */
export interface IAutoMovieCameraInspectionWitnessedOcclusion {
  /** Graded by witnesses. */
  status: "witnesses";

  /** The witness samples. */
  samples: IAutoMovieCameraInspection.IWitnesses;
}
