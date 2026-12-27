import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsEasedStep } from "../../services/AutoMovieKinematicsEasedStep";
import type { IPasses } from "../leg-solving/IPasses";
import { MOST_PRODUCT } from "./MOST_PRODUCT";
import { prepareShape } from "./prepareShape";

/**
 * Find the earliest share of its movement at which a freedom may meet its target, so that
 * what it still runs behind it fits into its room.
 *
 * The earlier it is met, the faster the freedom is for its way and its time. One that may choose its begin
 * is not met before the movement is fastest, because it would still gain speed behind its target and
 * run on farther than it has come. One whose begin is stated has no other way to the same speed, so it may where
 * its room is that wide. It runs on as far as its room, within the error that every judgement
 * of its range allows.
 *
 * The step is inverted for that way, and the step at the share found is judged. A share that
 * rounding leaves outside the error is enclosed from there and halved.
 *
 * @param way How far it goes to the target.
 * @param room How far it may go behind it, in the same unit.
 * @param near How far past its room counts as none, in the same unit.
 * @param gains Whether it may still gain speed at its target.
 */
export function earliestShare(
  passes: Pick<IPasses, "shapeStep">,
  peak: number,
  way: number,
  room: number,
  near: number,
  gains: boolean = false,
): IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> {
  const shape: ReturnType<typeof prepareShape> = prepareShape(passes, peak);
  /** How far it goes on behind the target. */
  const beyondOf = ({ done }: AutoMovieKinematicsEasedStep.IStep): number => way / done -
    way;
  let low: number = peak;
  let high: number = 1;
  const fastest: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = shape(
    { type: "share", share: peak },
  );
  if (!fastest.success) return fastest;
  if (beyondOf(fastest.value) <= room + near) {
    if (!gains || beyondOf(fastest.value) >= room - near) return fastest;
    const first: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = shape(
      { type: "product", product: MOST_PRODUCT },
    );
    if (!first.success || beyondOf(first.value) <= room + near) return first;
    low = first.value.share;
    high = peak;
  }
  // The middle of what is allowed. Without room it is above 0, so a speed is left at the target.
  const aim: number = (Math.max(0, room - near) + room + near) / 2;
  let share: number = Math.min(
    high,
    Math.max(
      low * (1 + Number.EPSILON),
      shareBefore(fastest.value, aim / (way + aim)),
    ),
  );
  let reach: number = share * Number.EPSILON;
  for (;;) {
    // Without any allowance the search ends where no number lies between both ends.
    const isLast: boolean = share <= low || share >= high;
    const found: IAutoMovieStagingResult<AutoMovieKinematicsEasedStep.IStep> = shape(
      { type: "share", share: isLast ? high : share },
    );
    if (!found.success || isLast) return found;
    const beyond: number = beyondOf(found.value);
    const isEarly: boolean = beyond > room + near;
    if (!isEarly && beyond >= room - near) return found;
    if (isEarly) low = share;
    else high = share;
    reach *= 2;
    const next: number = isEarly ? share + reach : share - reach;
    share = low < next && next < high ? next : (low + high) / 2;
  }
}

/**
 * The share behind the first bend at which a part of the step is left.
 *
 * In the last piece the part left is `thirds[2] r³ / 6` at a distance `r` from the end. In the middle one,
 * with no acceleration at the peak, the step goes on from there by `greatest u + thirds[1] u³ / 6`.
 * Its inverse series and Newton's method on it stay on the near side of the root.
 *
 * @param fastest The step at its peak.
 * @param left The part, below 1.
 */
function shareBefore(
  { bends, thirds, greatest, share: peak, done }: AutoMovieKinematicsEasedStep.IStep,
  left: number,
): number {
  if (left <= 0) return 1;
  const rest: number = AutoMovieGeometryMath.pow((6 * left) / thirds[2], 1 / 3);
  if (rest <= 1 - bends[1]) return 1 - rest;
  const gone: number = 1 - left - done;
  const bow: number = thirds[1] / 6;
  const even: number = gone / greatest;
  const bent: number = (-bow / greatest) * even * even;
  let u: number = even * (1 + bent * (1 + bent * (3 + 12 * bent)));
  for (let iteration: number = 0; iteration < MAX_ITERATIONS; ++iteration) {
    const next: number = (gone + 2 * bow * u * u * u) / (greatest + 3 * bow * u * u);
    const change: number = Math.abs(next - u);
    u = next;
    if (change <= Number.EPSILON) break;
  }
  return peak + u;
}

/**
 * Steps of Newton's method at most.
 *
 * The series is within 1e-2 of the root and each step about squares the error, so four reach the
 * rounding of a share. What they leave is enclosed by the search.
 */
const MAX_ITERATIONS: number = 4;
