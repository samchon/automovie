import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanClearance,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanClearancePath } from "../internal/humanClearancePath";
import type { IHumanClearancePath } from "../internal/IHumanClearancePath";
import type { IHumanFramePrepared } from "../../posture/internal/IHumanFramePrepared";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";

/*
 * Prepare a stair climb's swings (`climbStairs`): each swinging foot takes the
 * shortest path over the flight's profile (`AutoMovieMotionHumanClearance`),
 * travelled on minimum-jerk progress, and lifts before it travels, as a walking
 * foot does (`walkFoot`): its travel along the flight is held until the path
 * has lifted it over the floor's contact height
 * (`HUMAN_FOOT_BEARING`) and released over as much arc
 * again on a minimum-jerk weight, so no sole slides while it is still on the
 * floor. Holding the foot back only keeps it farther from the riser it must
 * clear.
 * Parameter framed: The flight's frame, its local +Z along the climb.
 * Parameter required: The least ankle height along the flight for a foot.
 * Returns: The swing between the foot's two placements, read at its ratio in
 * [0, 1].
 */
export function prepareClimbStairsSwing(
  framed: IHumanFramePrepared,
  required: (z: number) => number,
): (
  a: IAutoMovieMotionHumanFoot.IPlacement,
  b: IAutoMovieMotionHumanFoot.IPlacement,
) => (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const ease: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  return (
    a: IAutoMovieMotionHumanFoot.IPlacement,
    b: IAutoMovieMotionHumanFoot.IPlacement,
  ): ((ratio: number) => IAutoMovieMotionHumanFoot.IPlacement) => {
    const from: IAutoMovieVector3 = framed.local(a.ankle);
    const to: IAutoMovieVector3 = framed.local(b.ankle);
    const across: number = to.x - from.x;
    const forward: number = Math.max(1e-9, to.z - from.z);
    const path: IHumanClearancePath = prepareHumanClearancePath(
      { z: from.z, y: a.ankle.y },
      { z: to.z, y: b.ankle.y },
      required,
    );
    const lifted: number = path.lifted(HUMAN_FOOT_BEARING);
    const release: (travelled: number) => number = prepareRelease(lifted);
    return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => {
      const travelled: number = ease(Math.min(1, Math.max(0, ratio)));
      const at: IAutoMovieMotionHumanClearance.IPoint = path(travelled);
      const released: number = release(travelled);
      const z: number = from.z + (at.z - from.z) * released;
      return {
        ankle: framed.point({
          x: from.x + (across * (z - from.z)) / forward,
          y: at.y,
          z,
        }),
        rotation: b.rotation,
      };
    };
  };
}

/*
 * How far a swing's travel is released at a ratio of its arc, given the ratio
 * at which the path has lifted it; whole for a path that never lifts.
 */
function prepareRelease(lifted: number): (travelled: number) => number {
  if (lifted >= 1) return (): number => 1;
  const span: number = Math.max(1e-9, Math.min(lifted, 1 - lifted));
  const ease: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  return (travelled: number): number =>
    ease(Math.min(1, Math.max(0, (travelled - lifted) / span)));
}
