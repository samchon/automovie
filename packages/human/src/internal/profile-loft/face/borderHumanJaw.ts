import { AutoMovieGeometryPchip64, AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

import { HUMAN_HEAD_SITES } from "../limb/HUMAN_HEAD_SITES";

/** Directions between which the end of the neck passes from under the angle of the jaw to the throat. Over half as many the skin under the jaw would fall in a step. */
const ROUND: readonly [jaw: number, throat: number] = [15, 75];

// The measured border stations are close to a parabola, but the
// difference at the ramus would put the fold on a different row.
// Continue the side level to the angle, then reflect the last interval
// about the midline so that the two halves meet with the same tangent.
const { gonion, jawSide, jawBack, jawMiddle, jawFront, menton, cervical } = HUMAN_HEAD_SITES.landmarks;
const SITES = [gonion, jawSide, jawBack, jawMiddle, jawFront, menton];
const BORDER = new AutoMovieGeometryPchip64(
  [0, ...SITES.map((site) => site.direction), 2 * menton.direction - jawFront.direction],
  [gonion.place, ...SITES.map((site) => site.place), jawFront.place],
);
/** Degrees behind the side over which the row warp fades back to level behind the gonial angle. ESTIMATE: keeps neck rows behind the ear level so seating does not shear tilted rings behind the jaw. */
const REAR_LEVEL: number = 45;

/**
 * Both lines along which the skin folds under the jaw, in one direction from the side at 0 to the front at 90.
 * Behind the gonial angle (`direction < 0`) the warp fades smoothly back to level (`cervical.place` and `menton.place`)
 * so posterior neck sketch rows stay level with the trunk sections.
 *
 * @returns The place at which the neck ends, how far that line has passed from the side to the throat, and the place of the border of the jaw.
 *   The border passes through the held stations from the angle of the jaw to the menton.
 */
export function borderHumanJaw(
  direction: number,
): { readonly place: number; readonly throatward: number; readonly border: number } {
  const throatward: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(ROUND[0], ROUND[1], direction);
  const rear: number = direction < 0 ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, REAR_LEVEL, -direction) : 0;
  const frontPlace: number = LEAVE + throatward * (cervical.place - LEAVE);
  const frontBorder: number = BORDER.at(Math.max(0, Math.min(menton.direction, direction)));
  return {
    throatward,
    place: frontPlace + rear * (cervical.place - frontPlace),
    border: frontBorder + rear * (menton.place - frontBorder),
  };
}

/** Place under the angle of the jaw at which the skin leaves the neck. ESTIMATE: some 20 mm under it. */
const LEAVE: number = 1.19;
