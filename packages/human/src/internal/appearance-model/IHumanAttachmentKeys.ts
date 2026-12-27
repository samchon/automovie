import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

/** Poses at which some driven body shapes reach their full weight. */
export interface IHumanAttachmentKeys {
  /** Skin the body belongs to. */
  readonly skin: IAutoMovieHumanPreparedSkin;

  /**
   * The joints and the weights of all body shapes at each key pose, by the name of
   * the last driven shape with any weight, which has its full weight there.
   */
  readonly sampled: ReadonlyMap<string, {
    readonly bones: readonly IAutoMovieResolvedBone[];
    readonly weights: readonly number[];
  }>;

  /** Key poses that are refused or sample no shape of their own. */
  readonly lost: readonly string[];
}
