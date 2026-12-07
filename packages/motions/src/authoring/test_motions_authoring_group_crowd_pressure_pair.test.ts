import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanGroup,
  IAutoMovieSteerCrowd,
} from "@automovie/interface";
import { AutoMovieMotionHumanGroup } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../test/src/support/numeric/nclose";

/**
 * Pins the prepared travel of two people releasing a shallow shoulder contact.
 *
 * Scenarios:
 * 1. Each walker starts at its own mark and moves outward sooner with
 *    compression enabled. All later output samples clear both shoulder discs.
 * 2. At exact touching distance the same setting adds no motion.
 * 3. A deeper overlap between distinct marks still refuses public travel.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes shallow release, the zero-depth boundary, and persistent overlap.
 * @evidence contracts/development/testing.md#behavioral-verification Reads both prepared human travel frames through the public group command.
 * @evidence contracts/development/testing.md#independent-expectations Authored shoulder breadth and opposing marks determine the contact depth, outward directions and clearance. The control holds the desired speed and all other inputs fixed.
 */
export async function test_motions_authoring_group_crowd_pressure_pair(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const breadth: number =
    2 * (body.measure.shoulderHalfWidth + body.measure.upperArmRadius);
  const depth: number = 0.8 * AutoMovieEngineFilmTolerance.REFINEMENT;
  const start: number = 2;
  const end: number = start + 0.5;
  const panic: IAutoMovieSteerCrowd.IPanic = {
    body: 1000,
    friction: 0,
    speed: 1,
  };
  const directions: readonly number[] = [-1, 1];

  function steer(
    overlap: number,
    pressure: number,
  ): IAutoMovieMotionHumanGroup.ICrowdResult {
    const places = directions.map((sign) => ({
      at: { x: (sign * (breadth - overlap)) / 2, y: 0, z: 0 },
      yaw: 90 * sign,
    }));
    return AutoMovieMotionHumanGroup.crowd({
      ensemble: AutoMovieMotionHumanGroup.create({
        id: "shoulders",
        seed: "release",
        count: 2,
        bodies: [body],
        places,
      }),
      goals: places.map(({ at }, i) => [
        { x: at.x + 2 * directions[i]!, y: 0, z: 0 },
      ]),
      gait: "walk",
      mood: "panic",
      panic: { ...panic, body: pressure },
      start,
      end,
    });
  }

  const pressed = steer(depth, panic.body);
  const unforced = steer(depth, 0);
  const touches = steer(0, panic.body);
  const untouched = steer(0, 0);
  const persistent = steer(breadth / 4, panic.body);
  if (!pressed.success) throw new Error(pressed.reason);
  if (!unforced.success) throw new Error(unforced.reason);
  if (!touches.success) throw new Error(touches.reason);
  if (!untouched.success) throw new Error(untouched.reason);

  const left = pressed.trajectories[0]!.frame.samples;
  const right = pressed.trajectories[1]!.frame.samples;
  TestValidator.predicate(
    "the marks start in shallow contact and later prepared positions clear it",
    nclose(right[0]!.x - left[0]!.x, breadth - depth, 1e-9) &&
      left.slice(1).every(
        ({ x }, i): boolean => right[i + 1]!.x - x >= breadth,
      ),
  );
  for (const [i, sign] of directions.entries()) {
    const samples = pressed.trajectories[i]!.frame.samples;
    const reference = unforced.trajectories[i]!.frame.samples;
    const touching = touches.trajectories[i]!.frame.samples;
    const zero = untouched.trajectories[i]!.frame.samples;
    TestValidator.predicate(
      `member ${i} starts at its mark and steers farther along its outward route`,
      samples[0]!.time === start &&
        samples.at(-1)!.time === end &&
        nclose(samples[0]!.x, (sign * (breadth - depth)) / 2, 1e-9) &&
        samples.every(
          ({ x, z }, k): boolean =>
            sign * x >= (breadth - depth) / 2 - 1e-9 &&
            sign * x <= (breadth - depth) / 2 + 2 &&
            nclose(z, 0, 1e-9) &&
            (k === 0 || sign * (x - samples[k - 1]!.x) > 0),
        ) &&
        sign * (samples.at(-1)!.x - reference.at(-1)!.x) > 1e-6,
    );
    TestValidator.predicate(
      `member ${i} receives no added pressure without penetration`,
      touching.every(
        ({ x, z }, k): boolean =>
          nclose(x, zero[k]!.x, 1e-9) && nclose(z, zero[k]!.z, 1e-9),
      ),
    );
  }
  TestValidator.predicate(
    "an unresolved overlap between different people still refuses travel",
    !persistent.success &&
      persistent.kind === "participant" &&
      persistent.axis === "crowd" &&
      persistent.value === "shoulders.1",
  );
}
