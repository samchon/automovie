import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointPose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * One source pose's goal options for a limb prepared once: the fit request's
 * goal fields, with the reference given as the chain's own two records.
 */
export interface ILimbOptions
  extends Omit<
    IAutoMovieFitChainToTargetProps,
    | "skeleton"
    | "pose"
    | "chain"
    | "topology"
    | "jointAxes"
    | "restFrames"
    | "target"
    | "referencePose"
    | "referenceWeight"
  > {
  /**
   * The chain's articulation the fit stays near, and its weight against the
   * target, 1 when omitted; absent for none.
   */
  reference?: {
    upper: IAutoMovieJointPose;
    lower: IAutoMovieJointPose;
    weight?: number;
  };

  /**
   * The source pose's resolved frames by bone index, where the caller holds
   * them; the limb resolves them otherwise.
   */
  authored?: IAutoMovieResolvedBones;
}
