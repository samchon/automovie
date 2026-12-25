import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanTonguePose,
  IAutoMovieRigPose,
} from "@automovie/interface";

import { humanTonguePosePrepare } from "../../internal/head/tongue-pose/humanTonguePosePrepare";

/**
 * The tongue's articulation on the links of a prepared skin's tongue, from the
 * fields of a tongue pose.
 */
export namespace AutoMovieHumanTonguePose {
  /**
   * Prepare the values of tongue poses, to patch a skin instance
   * with or to author the values of a pose from.
   *
   * @param prepared The prepared skin: the rig of its model and its tongue motions.
   * @returns The reader of a tongue pose, listing a new array of the moved
   *   axes; empty while the skin has no tongue motions.
   */
  export function prepare(
    prepared: Pick<IAutoMovieHumanPreparedSkin, "model" | "tongueMotions">,
  ): (tongue: IAutoMovieHumanTonguePose) => readonly IAutoMovieRigPose.IValue[] {
    const { model: { rig }, tongueMotions } = prepared;
    return rig ? humanTonguePosePrepare(rig, tongueMotions) : () => [];
  }
}
