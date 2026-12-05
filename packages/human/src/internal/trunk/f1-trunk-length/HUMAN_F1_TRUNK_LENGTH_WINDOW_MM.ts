/**
 * The half window, mm, over which the map's slope turns at each corner. A
 * landmark's height scatters about its regression by 12.5 to 20.7 mm residual
 * SD (women), so the map cannot place its turns more sharply than that. It
 * must also stay under half the least gap between corners (63.8 mm,
 * iliocristale to the tenth rib on f1).
 */
export const HUMAN_F1_TRUNK_LENGTH_WINDOW_MM: number = 20;
