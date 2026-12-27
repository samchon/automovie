import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";

/** Directions between which the end of the neck passes from under the angle of the jaw to the throat. Over half as many the skin under the jaw would fall in a step. */
const ROUND: readonly [jaw: number, throat: number] = [15, 75];
/**
 * Both lines along which the skin folds under the jaw, in one direction from the side at 0 to the front at 90.
 *
 * @returns The place at which the neck ends, how far that line has passed from the side to the throat, and the place of the border of the jaw.
 *   All held places of the border lie on one parabola from the angle of the jaw to the menton.
 */
export function borderHumanJaw(
  direction: number,
): { readonly place: number; readonly throatward: number; readonly border: number } {
  const { gonion, menton, cervical }: typeof HUMAN_HEAD_SITES.landmarks = HUMAN_HEAD_SITES.landmarks;
  const throatward: number = U.smoothstepBetween(ROUND[0], ROUND[1], direction);
  const ahead: number = Math.max(0, direction) / menton.direction;
  return {
    throatward,
    place: LEAVE + throatward * (cervical.place - LEAVE),
    border: gonion.place - ahead * ahead * (gonion.place - menton.place),
  };
}

/** Place under the angle of the jaw at which the skin leaves the neck. ESTIMATE: some 20 mm under it. */
const LEAVE: number = 1.19;
