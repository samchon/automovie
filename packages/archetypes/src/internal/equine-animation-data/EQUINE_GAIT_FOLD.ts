import type { AutoMovieArchetypeEquineGait } from "../../animals/equine/AutoMovieArchetypeEquineGait";

/**
 * The peak fold of the carpus and of the hock in the swing, degrees, at the
 * walk and at the trot: the joints' ranges in Back, Schamhardt and Barneveld
 * 1996, Vet Q 18:79, Tables 1 and 2
 * (https://www.tandfonline.com/doi/pdf/10.1080/01652176.1996.9694699). The
 * canter and the gallop reuse the trot's.
 */
export const EQUINE_GAIT_FOLD: Readonly<AutoMovieArchetypeEquineGait.IFold> = {
  fore: [68.7, 90.8],
  hind: [35.6, 55.4],
};
