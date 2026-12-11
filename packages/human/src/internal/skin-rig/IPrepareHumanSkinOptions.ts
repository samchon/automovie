import type {
  IAutoMovieHumanFaceLandmarks,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

/** Optional inputs when preparing a realistic Human skin for posing. */
export interface IPrepareHumanSkinOptions {
  /** Revision key identifying the shape input (default `"default"`). */
  revision?: string;

  /** Skeleton id published in `skeleton.id` (default `"human-realistic"`). */
  skeletonId?: string;

  /** Skinning blend method (`"dual-quaternion"` default, or `"linear"`). */
  method?: "linear" | "dual-quaternion";

  /** Include shape-scaled joint-driven corrective morph targets (default `true`). */
  correctives?: boolean;

  /** Optional separate eye globe pieces (metres) to attach to `leftEye`/`rightEye`. */
  eyePieces?: readonly {
    name: string;
    positions: readonly number[];
    indices: readonly number[];
  }[];

  /**
   * Optional mouth pieces (metres): `mouth.teeth.upper` and `mouth.gum.upper`
   * attach to `head`, `mouth.teeth.lower`, `mouth.gum.lower` and
   * `mouth.tongue` to `jaw`.
   */
  mouthPieces?: readonly {
    name: string;
    positions: readonly number[];
    indices: readonly number[];
  }[];

  /**
   * The mouth whose fissure the skin opens (millimetres): its contact line
   * splits the lips' and the lining's `head` and `jaw` shares.
   */
  mouth?: IAutoMovieHumanOralAnatomy;

  /**
   * The face's landmarks (millimetres), which register MakeHuman's HM08 face
   * targets onto the skin. Omitted, the skin carries no face target; given,
   * the options carry `mouth` too.
   */
  faceLandmarks?: IAutoMovieHumanFaceLandmarks;
}
