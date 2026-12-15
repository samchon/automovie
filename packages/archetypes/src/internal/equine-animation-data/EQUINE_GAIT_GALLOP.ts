import type { AutoMovieArchetypeEquineGait } from "../../animals/equine/AutoMovieArchetypeEquineGait";

/**
 * The trot-gallop transition speed as it scales with body mass, the canter
 * being the gallop's slow form: `speed` at `mass` times the mass ratio to
 * `exponent`. Heglund and Taylor 1988 (J Exp Biol 138:301,
 * https://doi.org/10.1242/jeb.138.1.301), as a summary of the paper reads
 * (https://www.originalwisdom.com/wp-content/uploads/bsk-pdf-manager/2019/10/Heglund-and-Taylor_1988_Speed-and-stride-frequency-and-energy-cost-per-stride-how-do-they-change-with-body-size-and-gait.pdf):
 * "Transition speed rose with body mass to the power 0.216; stride frequency
 * there fell with body mass to the power -0.150." and "A 30 g mouse began to
 * gallop at 0.8 m/s, a 170 kg pony at 5 m/s." The coefficient of the paper's
 * Table 2 is unread (the journal's PDF refused the fetch and the summary
 * gives no table), so the pony's point anchors the power law; the same page
 * notes the paper's horse masses are given inconsistently.
 * `AutoMovieArchetypeHorseRide.ride`'s spec checks that the speed falls
 * inside the trot's and the canter's measured ranges.
 */
export const EQUINE_GAIT_GALLOP: Readonly<AutoMovieArchetypeEquineGait.IGallop> = {
  speed: 5,
  mass: 170,
  exponent: 0.216,
};
