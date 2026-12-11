import type {
  IAutoMovieHumanFaceLandmarks,
  IAutoMovieHumanOralAnatomy,
} from "@automovie/interface";

/** Inputs when preparing a realistic Human skin for posing. */
export interface IPrepareHumanSkinOptions {
  /** Revision key identifying the shape input (default `"default"`). */
  revision?: string;

  /** Skeleton id published in `skeleton.id` (default `"human-realistic"`). */
  skeletonId?: string;

  /** Skinning blend method (`"dual-quaternion"` default, or `"linear"`). */
  method?: "linear" | "dual-quaternion";

  /** Include shape-scaled joint-driven corrective morph targets (default `true`). */
  correctives?: boolean;

  /** Bake and resolve skin contact. Disable for the undeformed baseline. */
  contact?: boolean;

  /** Optional separate eye globe pieces (metres) to attach to `leftEye`/`rightEye`. */
  eyePieces?: readonly {
    name: string;
    positions: readonly number[];
    indices: readonly number[];
  }[];

  /**
   * Optional mouth pieces (metres): `mouth.teeth.upper` and `mouth.gum.upper`
   * ride `head`, `mouth.teeth.lower`, `mouth.gum.lower` and `mouth.tongue`
   * ride `jaw`.
   */
  mouthPieces?: readonly {
    name: string;
    positions: readonly number[];
    indices: readonly number[];
  }[];

  /**
   * The mouth whose fissure the skin opens (millimetres): its teeth place the
   * jaw joint, and its lining's binding splits the lining's `head` and `jaw`
   * shares.
   */
  mouth: IAutoMovieHumanOralAnatomy;

  /**
   * The face's landmarks (millimetres), which register MakeHuman's HM08 face
   * onto the skin: its targets and its `head` and `jaw` weights.
   */
  faceLandmarks: IAutoMovieHumanFaceLandmarks;
}
