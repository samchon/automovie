/*
 * A long held prop carried along a walk or a run: a prop held in one hand or
 * two whose end lies farther from the carrying grip than the hand hangs above
 * the floor at rest would drag that end if it hung with the swinging hand, so
 * the arms hold it still against the body, its end raised ahead.
 *
 * As a vaulter carries a pole (Coaches Insider, "Pole carry and drop"): the
 * carrying (top) hand at the hip, the forearm forward, and the pole "at 70
 * degrees from a long approach, almost at vertical" (`CARRY`), across the body
 * to the lower hand ahead of the trunk's middle. The prop's roll about its line
 * is the one that keeps the arms at their ease (`walkPoleFrame`).
 *
 * A walk cut into an action that plants the prop (a run into a vault,
 * `IHumanActionContext.cut`) lowers it continuously from the start to the cut,
 * the tip falling "the moment the vaulter moves", gradually: the lower hand is
 * the fulcrum, and the top hand rises past the ribs, the shoulder and the face
 * as the pole turns about it, down to the elevation the plant takes from the
 * overhead grip (the vault's `high`) and ahead along the run, never lower than
 * keeps the end a swinging toe's clearance off the floor
 * (`walkFoot.CLEARANCE`). One hand turns the prop about its own grip.
 */

/**
 * The carried prop's elevation above the horizontal at the run's start,
 * degrees: a long approach's carry (Coaches Insider, "Pole carry and drop").
 */
export const WALK_POLE_CARRIAGE_CARRY: number = 70;
