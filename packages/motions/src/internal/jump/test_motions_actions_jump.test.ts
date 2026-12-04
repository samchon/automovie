import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionHumanRefusal } from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { jumpLandingHeading } from "./jumpLandingHeading";
import { prepareJumpPath } from "./prepareJumpPath";
import { vclose } from "../../../../../test/src/features/internal/vclose";

namespace part_jump_landing_heading {
  /**
   * `jumpLandingHeading` turns a jump's two-foot landing by its twist's
   * fraction: whole twists land facing the flight's heading, a fractional twist
   * lands turned by that fraction of a turn on the level floor, a fractional
   * somersault cannot land upright, and a fractional twist onto a raised point
   * or a prop has no room for both turned footprints.
   *
   * Scenarios, the flight heading 37 degrees toward a floor point:
   *
   * 1. Two whole twists land at 37 degrees.
   * 2. 2¼ twists land at 37 + 90 = 127 degrees; one somersault with half a twist
   *    at 37 + 180 = 217.
   * 3. Half a somersault is refused on `turns`.
   * 4. A ¼ twist onto a point 0.3 m up is refused on `to`, onto a named prop on
   *    `on`.
   */
  export function verify(): void {
    const floor: IAutoMovieVector3 = { x: 1, y: 0, z: 1 };
    assert.deepEqual(
      [
    jumpLandingHeading({ to: floor, rotation: { twist: 2 } }, 37),
    jumpLandingHeading({ to: floor, rotation: { twist: 2.25 } }, 37),
    jumpLandingHeading({ to: floor, rotation: { somersault: 1, twist: 0.5 } }, 37),
],
      [37, 127, 217],
      "whole and fractional twists",
    );
    function refused(
      params: Parameters<typeof jumpLandingHeading>[0],
      axis: string,
    ): boolean {
      try {
        jumpLandingHeading(params, 37);
      } catch (error: unknown) {
        return (
          error instanceof AutoMovieMotionHumanRefusal && error.axis === axis
        );
      }
      return false;
    }
    assert.ok(refused({ to: floor, rotation: { somersault: 0.5 } }, "turns"), "half a somersault");
    assert.ok(
      refused({ to: { ...floor, y: 0.3 }, rotation: { twist: 0.25 } }, "to") &&
    refused({ to: floor, on: "box", rotation: { twist: 0.25 } }, "on"),
      "no room for a turned landing",
    );
  }
}

namespace part_jump_path_prepare {
  /** Rounding of one quintic Hermite evaluation, metres. */
  const ROUNDING: number = 1e-12;

  /** A finite-difference step, seconds. */
  const STEP: number = 1e-6;

  /** The finite difference's truncation over that step, metres per second. */
  const DIFFERENCE: number = 1e-5;

  /**
   * `jumpPath.prepare` draws the root on a quintic Hermite path between two
   * points and velocities: with both velocities and accelerations at rest it is
   * the minimum-jerk path, `p0 + (p1 - p0) s(u)` with `s(1/2) = 1/2`, and given
   * a start velocity it leaves at that velocity.
   *
   * Scenarios:
   *
   * 1. At its start and end the path is at its two points, and it holds them
   *    before and after.
   * 2. At rest at both ends, its middle second is half way.
   * 3. Given a start velocity, its first derivative there is that velocity.
   */
  export function verify(): void {
    const rest: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const p0: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const p1: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    const at: (t: number) => IAutoMovieVector3 = prepareJumpPath(
      p0,
      rest,
      p1,
      rest,
      2,
    );

    // 1. The ends, held outside.
    assert.ok(vclose(at(0), p0, ROUNDING), "the start");
    assert.ok(vclose(at(2), p1, ROUNDING), "the end");
    assert.ok(vclose(at(-1), p0, ROUNDING), "held before");
    assert.ok(vclose(at(5), p1, ROUNDING), "held after");

    // 2. Half way at the middle.
    assert.ok(vclose(at(1), { x: 0.5, y: 1, z: 1.5 }, ROUNDING), "half way");

    // 3. Leaving at the given velocity.
    const v0: IAutoMovieVector3 = { x: 0.5, y: -1, z: 2 };
    const moving: (t: number) => IAutoMovieVector3 = prepareJumpPath(
      p0,
      v0,
      p1,
      rest,
      2,
    );
    const ahead: IAutoMovieVector3 = moving(STEP);
    assert.ok(
      vclose({
    x: (ahead.x - p0.x) / STEP,
    y: (ahead.y - p0.y) / STEP,
    z: (ahead.z - p0.z) / STEP,
}, v0, DIFFERENCE),
      "the start velocity",
    );
  }
}

export async function test_motions_actions_jump(): Promise<void> {
  part_jump_landing_heading.verify();
  part_jump_path_prepare.verify();
}
