import type {
  IAutoMovieRecoveryCameraFeaturePopulation,
  IAutoMovieRecoveryCameraMatch,
  IAutoMovieRecoveryCameraPairInput,
  IAutoMovieRecoveryCameraSource,
} from "../..";
import type { IAutoMovieRecoveryCameraPairEstimateAccepted } from "./IAutoMovieRecoveryCameraPairEstimateAccepted";
import type { IAutoMovieRecoveryCameraPairEstimateRefused } from "./IAutoMovieRecoveryCameraPairEstimateRefused";

/**
 * Tentative correspondences and the qualification outcome for two calibrated
 * images. Use `status` to determine whether the observation supports a pose. An
 * accepted pose uses the first camera's unit-baseline gauge. Physical scale
 * remains unknown, and the correspondences remain tentative.
 */
export type IAutoMovieRecoveryCameraPairEstimate =
  | IAutoMovieRecoveryCameraPairEstimateAccepted
  | IAutoMovieRecoveryCameraPairEstimateRefused;

/** Observations of a camera pair estimate. */
export namespace IAutoMovieRecoveryCameraPairEstimate {
  /** Observations retained whether or not the camera qualifies. */
  export interface IObservations {
    /** Version of the camera-pair evidence record. */
    schema: "automovie-recovery-camera-pair-estimate-v1";

    /** Fixed scene identity supplied by the caller. */
    objectId: string;

    /** Source category for the evidence, copied from the acquisition input. */
    cohort: IAutoMovieRecoveryCameraPairInput["cohort"];

    /** Qualification policy used for this observation. */
    policy: IAutoMovieRecoveryCameraPairInput["policy"];

    /**
     * Declared work limits. The feature and consensus counts report actual
     * work.
     */
    budget: IAutoMovieRecoveryCameraPairInput["budget"];

    /** Caller-supplied source identities and camera assertions. */
    sources: IAutoMovieRecoveryCameraSource[];

    /** Feature counts in source order. */
    features: IAutoMovieRecoveryCameraFeaturePopulation[];

    /** Tentative mutual appearance matches and their fitted support flags. */
    matches: IAutoMovieRecoveryCameraMatch[];
  }
}
