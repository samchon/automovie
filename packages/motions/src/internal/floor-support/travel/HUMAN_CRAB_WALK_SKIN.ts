/*
 * A supine quadrupedal crawl, the crab walk (`IAutoMovieMotionHumanCrabWalk`).
 * The body settles from where it is onto its hands, planted behind the
 * shoulders, and its feet, planted ahead of the hips, with the pelvis lifted to
 * the authored height, then travels in the diagonal sequence of a quadrupedal
 * walk: the right hand and the left foot swing together while the other pair
 * bears, then the other pair. The travel follows one minimum-jerk progress, so
 * the crawl leaves and arrives at rest; each swinging end lifts on a half sine
 * over its swing. The hands and the feet are the only contacts. A full backbend
 * arches the spine and hangs the head back, and is refused for a body whose
 * spine and chest cannot extend as far.
 *
 * Sources: the diagonal sequence of quadrupedal walking (Hildebrand,
 * Symmetrical gaits of horses, Science 150, 1965) carried to a supine crawl;
 * the trunk and stance values are authored.
 */

/**
 * How far above the floor a planted palm's surface lies, metres: the floor
 * contact's skin.
 */
export const HUMAN_CRAB_WALK_SKIN: number = 0.005;
