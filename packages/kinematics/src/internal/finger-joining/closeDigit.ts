import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
} from "@automovie/geometry";
import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IJoiningDigit } from "./IJoiningDigit";
import type { IJoiningObstacle } from "./IJoiningObstacle";

const AXES = ["flexion", "abduction", "twist"] as const;

/**
 * Close a digit along a way of poses until each of its segments rests on
 * something.
 *
 * All joints turn together. Where a segment touches, the joints up to it stop
 * and those beyond it go on, as in a breakaway hand (Miller and Allen, "GraspIt!
 * A versatile simulator for robotic grasping", IEEE Robotics and Automation
 * Magazine 11(4), 2004, automatic grasp closing).
 *
 * A step is no longer than the free distance over the greatest speed that a
 * point of the segment can have, so nothing is passed over (conservative
 * advancement: FCL ae86ecde mesh_conservative_advancement_traversal_node-inl.h:150-164
 * and triangle_motion_bound_visitor-inl.h:128-147, tested by
 * test/test_fcl_collision.cpp:124-143). It is also no shorter than what a film
 * can show, which bounds the number of steps by the length of the way.
 *
 * @param way The poses that the digit passes, from open to closed.
 * @returns The joints where the digit rests.
 */
export function closeDigit(
  digit: IJoiningDigit,
  way: readonly (readonly IAutoMovieJointPose[])[],
  obstacles: readonly IJoiningObstacle[],
): readonly IAutoMovieJointPose[] {
  const { links, levers, place } = digit;
  /** Metres that each segment is from each obstacle that it can touch. */
  function measure(joints: readonly IAutoMovieJointPose[]): number[][] {
    const cores = place(joints);
    return links.map(({ bone, radius }, i) =>
      obstacles.map(({ distance, meets }) =>
        meets && !meets(bone) ? Infinity : distance(...cores[i]!) - radius,
      ),
    );
  }
  let joints: readonly IAutoMovieJointPose[] = way[0]!;
  let before: number[][] = measure(joints);
  // Flesh gives way by a contact's film tolerance, and flesh that already overlaps at rest stays as it is.
  const floors: readonly (readonly number[])[] = before.map((gaps) =>
    gaps.map((gap) => Math.min(gap, -Film.FILM_SITE)),
  );
  const clear = (gaps: readonly number[][], link: number): number =>
    gaps[link]!.reduce(
      (least, gap, k) => Math.min(least, gap - floors[link]![k]!),
      Infinity,
    );
  let resting: number = 0;
  for (const goal of way.slice(1)) {
    const from: readonly IAutoMovieJointPose[] = joints;
    const turns: readonly number[] = goal.map((joint, i) =>
      AXES.reduce((sum, axis) => sum + Math.abs((joint[axis] ?? 0) - (from[i]![axis] ?? 0)), 0) * Q.DEG2RAD);
    for (let share: number = 0; share < 1 && resting < links.length;) {
      const speeds: number[] = links.map((_, link) => {
        let speed: number = 0;
        for (let joint: number = resting; joint <= link; ++joint)
          speed += turns[joint]! * levers[joint]![link]!;
        return speed;
      });
      const step: number = speeds.reduce(
        (least, speed, link) =>
          speed > 0 && link >= resting
            ? Math.min(
                least,
                Math.max(clear(before, link), Film.FILM_REFINEMENT) / speed,
              )
            : least,
        1 - share,
      );
      const next: number = step >= 1 - share ? 1 : share + step;
      const turned: IAutoMovieJointPose[] = goal.map((joint, i) =>
        i < resting
          ? joints[i]!
          : {
              bone: joint.bone,
              flexion: between(from[i]!.flexion, joint.flexion, next),
              abduction: between(from[i]!.abduction, joint.abduction, next),
              twist: between(from[i]!.twist, joint.twist, next),
            },
      );
      const after: number[][] = measure(turned);
      const touching: number = links.reduce((last, _, link) => link >= resting && speeds[link]! > 0 &&
        clear(after, link) < Math.min(0, clear(before, link)) ? link : last, -1);
      if (touching >= 0) {
        resting = touching + 1;
        continue;
      }
      share = next;
      joints = turned;
      before = after;
    }
  }
  return joints;
}

function between(
  a: number | null | undefined,
  b: number | null | undefined,
  share: number,
): number {
  return (a ?? 0) + share * ((b ?? 0) - (a ?? 0));
}
