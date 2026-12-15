import type { AutoMovieArchetypeEquineGait } from "../../animals/equine/AutoMovieArchetypeEquineGait";

/**
 * The head's pitch range in a stride, degrees, by gait: 9 at walk, 5 at trot
 * and 10 at canter, the head's pitch displacement relative to space (Dunbar
 * et al. 2008, J Exp Biol 211:3889, Table 1,
 * https://pmc.ncbi.nlm.nih.gov/articles/PMC2768006). The gallop reuses the
 * canter's; no measured value was found. Dunbar et al. time the nod to the
 * footfalls: at the walk the head and neck pitch on the trunk as one, nose-up
 * in the latter part of each forelimb's support (`support`); at the canter
 * retraction, nose-up, begins at the leading forelimb's touchdown (`lead`),
 * and the gallop is timed as the canter; at the trot the head bobs slightly
 * as the body rises and falls (pitch "so small as to be insignificant" in
 * their Fig. 9B), and its nose-down as the trunk sinks (`bob`) is a
 * provisional reading of that sentence.
 */
export const EQUINE_GAIT_NOD: Readonly<Record<AutoMovieArchetypeEquineGait.Gait, number>> = {
  walk: 9,
  trot: 5,
  canter: 10,
  gallop: 10,
};
