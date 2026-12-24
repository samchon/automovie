import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IHumanLipSeal } from "./IHumanLipSeal";
import type { prepareHumanSkinTargetShape } from "./prepareHumanSkinTargetShape";

/** What the mouth's own correctives read (`prepareHumanMouthTargets`). */
export interface IHumanMouthTargetInput {
  seal: IHumanLipSeal;

  /** The skin at rest, metres. */
  positions: ArrayLike<number>;

  /** Expressions without a jaw motion, each with its indices and normals. */
  face: readonly IAutoMovieMeshMorphTarget[];

  shape: ReturnType<typeof prepareHumanSkinTargetShape>;

  /** The opening jaw. Omitted for a head whose jaw does not open. */
  jaw?: {
    /** The opening's corrective, which weighs the flexion over `full`. */
    corrective: IAutoMovieMeshMorphTarget;

    /** Flexion at the whole opening and at the joint's limit, degrees. */
    full: number;
    limit: number;

    /** The visemes' targets, each with the flexion that its jaw takes, degrees. */
    speech: readonly (readonly [target: IAutoMovieMeshMorphTarget, flexion: number])[];

    /**
     * Pose the skin at a flexion in degrees under weighed targets. `skin` is the
     * caller's to change, and `turnBack` carries a shift in the pose before the
     * skin's turn.
     */
    pose(
      flexion: number,
      targets: readonly (readonly [target: IAutoMovieMeshMorphTarget, weight: number])[],
    ): {
      skin: Float64Array;
      turnBack: (v: number, shift: readonly number[], out: number[]) => void;
    };
  };
}
