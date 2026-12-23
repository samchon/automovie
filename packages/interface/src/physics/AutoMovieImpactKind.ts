/**
 * Qualitative outcome of resolveImpact's deterministic collision heuristic:
 * bounce, embed, through or deflect. These values describe advice, not a full
 * contact simulation or material fracture proof.
 *
 * @todo Waits for the engine to balance a body over all its contacts, whatever
 *   their number and slope. Then that condition on forces replaces this type.
 */
export type AutoMovieImpactKind = "bounce" | "embed" | "through" | "deflect";
