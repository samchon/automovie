/**
 * The intoxicated walk (provisional): the slow walk's Froude number, the
 * multiple of a sober walk's step-to-step unevenness, and the wander, a
 * waypoint every `every` hip heights of the way set aside by up to `aside`
 * hip heights to a seeded side. At 0.11 % breath alcohol people widen their
 * steps, turn their feet out and sway more (Gimunova et al. 2022, Sci Rep
 * 12); the step width and the foot rotation are not modelled here.
 */
export const HUMAN_GAIT_DRUNK: Readonly<IDRUNKItem> = {
  froude: 0.12,
  unevenness: 3,
  every: 2,
  aside: 0.15,
};

/**
 * The record of `IDRUNKItem`'s site.
 */
type IDRUNKItem = {
  froude: number;
  unevenness: number;
  every: number;
  aside: number;
};
