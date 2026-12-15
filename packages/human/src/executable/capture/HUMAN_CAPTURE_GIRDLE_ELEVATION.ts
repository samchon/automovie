/**
 * Girdle abduction, in degrees, that an overhead abduction capture pose
 * stages on the shoulder before the humerus.
 *
 * A clinical shoulder endpoint is humerothoracic: it already contains the
 * girdle's share of the elevation (`docs/anatomy/joint-range.md`; Ludewig
 * et al. 2009 report shoulder-complex motion against humerothoracic
 * elevation, `docs/sources/ludewig-2009-shoulder-complex.md`). The humerus
 * therefore takes the endpoint less this share. The girdle's abduction lies
 * in the abduction plane, so the two add, and the arm reaches the endpoint
 * instead of crossing over the head.
 *
 * The value is a staging convention, not a measured share. It is the girdle
 * abduction that `HUMAN_CAPTURE_POSE_MATRIX`'s `overhead-reach-180` has staged
 * since #4652. The skeleton has one girdle joint, and measurements split the
 * girdle's motion unevenly: from 30 to 120 degrees of elevation, Ludewig et
 * al. find the clavicle elevating about 6 degrees and the scapula rotating
 * upward about 39 degrees. The reach does not depend on the split.
 */
export const HUMAN_CAPTURE_GIRDLE_ELEVATION: number = 30;
