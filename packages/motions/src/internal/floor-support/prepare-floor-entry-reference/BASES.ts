import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

/*
 * How a law that gets the body down onto the floor (a crawl, an inchworm, a lie
 * down) starts from the base it is entered on.
 *
 * Each such law has its own way down from standing. Entered off its feet, on
 * the knees or crouched over the hands (where a crawl ends), the body is
 * already low, so the law's first floor posture is reached by a blend from the
 * posture the entry displays, the hips carried straight between the two,
 * instead of from a standing body put back at the entry's root. A base with no
 * way down planned from it (lying, seated, hanging, leaning) is refused, so a
 * composition never jumps from one base to another.
 */

/**
 * The bases a floor law starts from: standing by its own way down, kneeling
 * and crouched by a blend from the displayed entry.
 */
export const BASES: readonly IAutoMovieMotionHumanBase.Kind[] = [
  "standing",
  "kneeling",
  "crouched",
];
