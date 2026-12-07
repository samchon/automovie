import type {
  AutoMovieGripKind,
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/**
 * The solids a site's closure reads, placed at an action second: a prop's
 * shapes on its frame; another performer's colliders on their displayed
 * bones; or the acting performer's colliders and wrist on one prepared pose.
 * The own-body solids exclude the closing hand and forearm.
 */
export interface ISolids {
  grip: AutoMovieGripKind;
  colliders: IAutoMovieCurlChainUntilContact.ICollider[];
  wrist?: IAutoMovieMotionHumanHand.IWrist;
}
