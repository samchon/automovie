/**
 * The lunge line of a lunged equid (`AutoMovieArchetypeEquineLunge`): its own
 * lead paid out from the halter to the handler's line hand at the circle's
 * centre, and carried from one hand to the other at a change of rein.
 *
 * Package-private: workspace specs import it from its source path, and the
 * packed export map does not publish it.
 */
/**
 * The handler's line hand: where the lunge line leaves it, in the frame of
 * the handler at the centre facing the equid.
 */
export interface IEquineLungeLineHand {
  /** Height above the floor, metres. */
  height: number;

  /** Distance out from the centre toward the equid, metres. */
  reach: number;

  /**
   * Distance aside toward the rein's side, the side the equid's head is on,
   * metres.
   */
  spread: number;
}
