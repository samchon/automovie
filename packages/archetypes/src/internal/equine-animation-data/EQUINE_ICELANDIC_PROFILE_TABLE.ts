import { AutoMovieArchetypeEquineGait } from "../../animals/AutoMovieArchetypeEquineGait";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { EQUINE_ICELANDIC_PROFILE_DATA_TOLT } from "./EQUINE_ICELANDIC_PROFILE_DATA_TOLT";
import { EQUINE_ICELANDIC_PROFILE_DATA_PACE } from "./EQUINE_ICELANDIC_PROFILE_DATA_PACE";

/**
 * Native Icelandic clock with explicit-only alternate gait rows. Source for
 * both measured gait clocks: Robilliard, Pfau and Wilson 2007, J Exp Biol
 * 210:187, Tables 1 and 2
 * (https://journals.biologists.com/jeb/article/210/2/187/17107/Gait-characterisation-and-classification-in-horses).
 * The common horse's available walk and trot shape ranges are the authored
 * carriage proxies for tölt and pace, respectively. Both new gait tables use
 * left fore/hind stance means and the reported stride period and SD. Table 1
 * describes the distinguishing footfall sequences. Even quarter phases for
 * tölt and exact coincidence for each lateral pace pair are repeatable
 * construction choices for representative takes. The four ordinary gait rules
 * and mean-height scaling remain from the standard table.
 */
export const EQUINE_ICELANDIC_PROFILE_TABLE: AutoMovieArchetypeQuadrupedGait.ITable = {
  ...AutoMovieArchetypeEquineGait.TABLE,
  explicit: [
    ...(AutoMovieArchetypeEquineGait.TABLE.explicit ?? []),
    "tolt",
    "pace",
  ],
  gaits: {
    ...AutoMovieArchetypeEquineGait.TABLE.gaits,
    tolt: EQUINE_ICELANDIC_PROFILE_DATA_TOLT,
    pace: EQUINE_ICELANDIC_PROFILE_DATA_PACE,
  },
};
