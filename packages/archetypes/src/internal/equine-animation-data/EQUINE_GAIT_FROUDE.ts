/**
 * The Froude number at which horses change from walk to trot: 0.35, speed
 * squared over gravity times leg length, across nine horses of 90 to 720 kg
 * and legs of 0.7 to 1.4 m changing at 1.6 to 2.3 m/s (Griffin, Kram, Wickler
 * and Hoyt 2004, J Exp Biol 207:4215, abstract,
 * https://journals.biologists.com/jeb/article/207/24/4215/2679/Biomechanical-and-energetic-determinants-of-the).
 * The change point is the square root of this times gravity times the leg's
 * length. The paper's Methods, which name the landmark its leg length was
 * measured to, could not be read (the article page shows the abstract only,
 * the journal's PDF refused the fetch, and searches for a copy found none);
 * the hip joint's height from the ground (`AutoMovieArchetypeEquine.rig`)
 * stands for it, a provisional choice consistent with the paper's figures:
 * its 1.4 m for its 720 kg horse against 1.29 m at the hip of the 718 kg,
 * 1.80 m warmblood the bands allow.
 */
export const EQUINE_GAIT_FROUDE: number = 0.35;
