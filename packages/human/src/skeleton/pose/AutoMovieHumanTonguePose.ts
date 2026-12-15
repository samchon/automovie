import type {
  IAutoMovieHelperPose,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanTonguePose,
} from "@automovie/interface";

import { humanTonguePosePrepare } from "../../internal/head/tongue-pose/humanTonguePosePrepare";

/**
 * The tongue's articulation on a prepared skin's tongue helpers, from the
 * MetaHuman tongue controls a tongue pose names.
 */
export namespace AutoMovieHumanTonguePose {
  /**
   * Prepare the helper articulation of tongue poses, to patch a skin instance
   * with or to author a pose's `helpers` from.
   *
   * @param prepared The prepared skin: its skeleton and tongue motions.
   * @returns The reader of a tongue pose, listing a new array of the moved
   *   helpers; empty while the skin has no tongue motions.
   */
  export function prepare(
    prepared: Pick<IAutoMovieHumanPreparedSkin, "skeleton" | "tongueMotions">,
  ): (tongue: IAutoMovieHumanTonguePose) => IAutoMovieHelperPose[] {
    return humanTonguePosePrepare(prepared);
  }
}
