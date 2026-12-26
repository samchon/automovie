import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";

/** Directions between which the end of the neck passes from the angle of the jaw to the throat. Over half as many the skin under the jaw would fall in a step. */
const ROUND: readonly [jaw: number, throat: number] = [15, 75];

/** Where the neck ends under the jaw in a direction: at the angle of the jaw at the side, and at the throat in front. */
export function borderHumanJaw(direction: number): { readonly place: number; readonly throatward: number } {
  const { gonion, cervical }: typeof HUMAN_HEAD_SITES.landmarks = HUMAN_HEAD_SITES.landmarks;
  const throatward: number = U.smoothstepBetween(ROUND[0], ROUND[1], direction);
  return { throatward, place: gonion.place + throatward * (cervical.place - gonion.place) };
}
