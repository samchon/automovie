/*
 * The limb tuck of a jump's flight: each fore's carpus folds to the jumping
 * horse's measured maximum, each hind shortens by its measured greatest
 * shortening, and the hoof hangs from the folded limb.
 *
 * St George, Clayton, Sinclair, Richards, Roy and Hobbs 2021, Muscle Function
 * and Kinematics during Submaximal Equine Jumping, Animals 11:414, Table 1
 * (https://doi.org/10.3390/ani11020414; seventeen horses over a 1.0 m vertical)
 * report the maximum carpus flexion over the jump stride: trailing fore 128.3 ±
 * 7.2 and leading fore 130.7 ± 9.8 degrees in the intermediate-elevation group,
 * reached at 24.8 and 28.2 % of the jump stride, after takeoff.
 * `EQUINE_TUCK_FOLD` is the mean of those two group means. The same table
 * gives no hock angle; it gives the hindlimb's greatest shortening
 * (`EQUINE_TUCK_SHORTENING`), from which `hindEquineTuck` finds the hock fold.
 */
/**
 * The fore's carpal fold at the height of the tuck, degrees: the mean of St
 * George et al. 2021's trailing (128.3) and leading (130.7) fore maxima,
 * intermediate group.
 */
export const EQUINE_TUCK_FOLD: number = (128.3 + 130.7) / 2;
