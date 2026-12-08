import type { IAutoMovieMotionHumanCarried } from "@automovie/interface";

import { RADIANS } from "../angle-units/RADIANS";

/**
 * Where a straddling rider's shins hang from its seat, an arm's length from the
 * carrier's resting region, toward the hand's side: the leg drawn in its own
 * sagittal plane, the thigh flexed `flexion` forward from hanging and the shin
 * `knee` back from the thigh, a mid-shin a thigh plus half a shin out for thigh
 * and shin of one length, then turned out about the forward axis by
 * `abduction`. Only the direction carries: the registration turns the rider to
 * its holds' directions from the resting point.
 * Parameter legs: The carry's hip flexion, knee flexion and hip abduction, degrees.
 * Returns: The offset, arm lengths.
 */
export function straddled(
  legs: readonly [number, number, number],
): IAutoMovieMotionHumanCarried.IOffset {
  const [flexion, knee, abduction] = legs;
  const down: number =
    -Math.cos(flexion * RADIANS) - Math.cos((flexion - knee) * RADIANS) / 2;
  const ahead: number =
    Math.sin(flexion * RADIANS) + Math.sin((flexion - knee) * RADIANS) / 2;
  const out: number = -down * Math.sin(abduction * RADIANS);
  const up: number = down * Math.cos(abduction * RADIANS);
  const length: number = Math.hypot(out, up, ahead);
  return { out: out / length, up: up / length, forward: ahead / length };
}
