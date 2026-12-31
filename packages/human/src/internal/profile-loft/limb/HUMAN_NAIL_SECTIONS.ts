/** Material shares along a nail, common to the plate and its bed. */
const release = { from: 0.62, over: 0.22 } as const;

/**
 * The root, the centre and both ends of the free-edge transition
 * separate the changes of law. The negative shares bury the root
 * under the skin before the visible plate begins.
 */
export const HUMAN_NAIL_SECTIONS = {
  release,
  places: [-0.18, -0.1, -0.025, 0, 0.05, 0.125, 0.25, 0.5,
    release.from, 0.7, release.from + release.over, 0.94, 1],
} as const;
