/*
 * An equid's riding tack, laid on its body: a riding saddle with its seat,
 * pommel and cantle, two stirrups on their leathers, two reins from the mouth
 * back to the hands, and the lead rope beside the head. It is kept apart from
 * `createHorse` so each file stays within its size.
 *
 * The saddle sits on the back where the rig's `hitch` is,
 * `AutoMovieArchetypeEquine.SADDLE` behind the shoulder joints, and its read
 * weight is added on top of the equid's drawn mass; every other part is
 * massless, no maker's weight having been read for it.
 */
/**
 * Flexible reins/lead follow two declared span anchors, so none is a rigid
 * head-carried part.
 */
export const EQUINE_SADDLE_HEAD: readonly string[] = [];
