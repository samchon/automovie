import { humanConicSectionClamp } from "./humanConicSectionClamp";

/**
 * Places the feature at `share` of the chord remaining after `previous`.
 *
 * Use zero for `previous` at the first feature of a run.
 */
export function humanConicSectionAlong(
  previous: number,
  share: number,
): number {
  return previous + (1 - previous) * humanConicSectionClamp(share);
}
