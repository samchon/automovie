import type { AutoMovieArchetypeEquineGait } from "../../animals/equine/AutoMovieArchetypeEquineGait";
import { EQUINE_GAIT_WARMBLOOD } from "./EQUINE_GAIT_WARMBLOOD";

/**
 * How far the trunk rises and falls in a stride, as a fraction of the height
 * at the withers: the withers' vertical range of warmbloods, 33.4 mm at walk
 * and 92.2 mm at trot (Rhodin et al. 2022, Tables 2 and 3, the same paper),
 * over their `WARMBLOOD` height, so an animal of another height rises and
 * falls in proportion, as dynamic similarity scales every length: a
 * derivation. The same paper's Icelandic horses rise 46.8 mm at trot at 1.41
 * m, less than the warmbloods' share, so the share is the warmbloods' and not
 * every breed's. The canter and the gallop reuse the trot's; no measured
 * value was found.
 */
export const EQUINE_GAIT_BOB: Readonly<Record<AutoMovieArchetypeEquineGait.Gait, number>> = {
  walk: 0.0334 / EQUINE_GAIT_WARMBLOOD,
  trot: 0.0922 / EQUINE_GAIT_WARMBLOOD,
  canter: 0.0922 / EQUINE_GAIT_WARMBLOOD,
  gallop: 0.0922 / EQUINE_GAIT_WARMBLOOD,
};
