import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

import { prepareHumanGaitSneaking } from "../locomotion/prepareHumanGaitSneaking";

/**
 * Forefoot contact with a representative 14.7 degree foot-floor inclination.
 * The magnitude is the measured toe-first initial contact mean in the pre-op
 * cohort of Vette et al. (2018). De Pieri et al. (2022), Figure 2, established
 * that healthy people voluntarily walking on their toes also keep the heel
 * clear through stance. The preset takes the measured contact angle as its
 * held elevation and passes it to the ordinary forefoot rocker for push-off.
 * @see https://pubmed.ncbi.nlm.nih.gov/30326414/
 * @see https://doi.org/10.3389/fbioe.2022.810560
 */
export const TIPTOE_GAIT: IAutoMovieMotionHumanWalkGait = prepareHumanGaitSneaking(
  {
    heels: 14.7,
  },
);
