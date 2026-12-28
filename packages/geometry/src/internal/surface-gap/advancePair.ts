import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { separateCores } from "../shape-separation/separateCores";
import type { ISurfaceGapWorkspace } from "./ISurfaceGapWorkspace";
import { copySeparation } from "./copySeparation";

/**
 * Shorten `work.ahead` to the way that A may go along `work.course` before two convex parts come
 * nearer than `work.clear`.
 *
 * Two convex parts stay on their sides of the plane between their nearest places for as long as they
 * have not gone its gap toward each other. The part goes so far and the plane is asked again there, as
 * Newton's method does on their distance, which is convex along the way. So it never goes too far, one
 * plane answers for a corner over a face, and a part that no longer comes nearer never will.
 *
 * @reference G. van den Bergen, "Ray Casting against General Convex Objects with Application to
 *   Continuous Collision Detection", 2004, the advance to the supporting plane
 *
 * `work.trial` holds the pair as it stands. Where it is in the way, `work.best` receives it as it
 * stands at the end of the way.
 */
export function advancePair(
  one: ISeparationCore,
  two: ISeparationCore,
  work: ISurfaceGapWorkspace,
): void {
  const { trial, course, placed, carried, clear, still } = work;
  let gone: number = 0;
  for (let step: number = 0; step < MAX_ADVANCES; ++step) {
    const { normal: { x, y, z }, distance } = trial;
    const closing: number = x * course[0]! + y * course[1]! + z * course[2]!;
    if (closing <= 0) return;
    const more: number = Math.max(0, distance - clear) / closing;
    gone += more;
    if (gone >= work.ahead) return;
    if (more <= still) {
      if (more > 0) {
        carried.set(placed);
        for (let k: number = 0; k < 3; ++k) carried[k]! += gone * course[k]!;
        if (
          !separateCores(one, carried, 0, two, carried, 7, clear + work.ahead - gone, work.separation, trial)
        )
          return;
      }
      break;
    }
    carried.set(placed);
    for (let k: number = 0; k < 3; ++k) carried[k]! += gone * course[k]!;
    // Beyond this distance the rest of the way cannot bring them together.
    if (
      !separateCores(one, carried, 0, two, carried, 7, clear + work.ahead - gone, work.separation, trial)
    )
      return;
  }
  work.ahead = gone;
  work.limit = clear + gone;
  copySeparation(trial, work.best);
}

/** Each advance ends short of the other part, so stopping early costs way and no truth. */
const MAX_ADVANCES: number = 32;
