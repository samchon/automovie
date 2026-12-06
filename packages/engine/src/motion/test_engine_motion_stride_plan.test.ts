import {
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionStride,
  AutoMovieEngineMotionTrajectory,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionGround,
  IAutoMovieMotionStride,
  IAutoMovieTransform,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `AutoMovieEngineMotionStride.preparePlan` plants a limb at Raibert's neutral point
 * over Hildebrand stance windows and swings it between plants, as a pure
 * function of time.
 *
 * Scenarios:
 *
 * 1. A carrier walking straight at 1.5 m/s on a 1 Hz planned cycle, with a 0.6
 *    duty factor and a 0.25 touchdown share, plans stances at turns
 *    `k + 0.25` to `k + 0.85` covering the window and the swing beyond its end,
 *    each plant `v T_s / 2 = 0.45` m ahead of the mount's touchdown position,
 *    the closed form of Raibert's neutral point.
 * 2. A planted foot holds its plant; a swinging foot follows the minimum-jerk
 *    share horizontally and reaches the lift height at mid-swing; it leaves
 *    and meets each plant continuously.
 * 3. On a circular carrier path and a sloped ground each plant is the mount's
 *    world point at the stance's middle second, on the ground, facing the
 *    carrier's heading then.
 * 4. A mirrored carrier and mount give mirrored plants; a translated carrier
 *    and ground give translated plants; shuffled, repeated reads agree bitwise
 *    with sequential ones.
 * 5. A cycle that stops mid-stride leaves its last foot planted for good,
 *    under the mount at the middle of that stance's part inside the window.
 * 6. A duty factor of 0 or 1, a touchdown share of 1, a negative lift and a
 *    window that ends before it starts are refused.
 * 7. The head pitches at lift-off, the gait clock's origin or the leading
 *    touchdown, at the timing's own sign and number of beats.
 * 8. A window ending at a reachable lift-off includes the incoming plant and
 *    reads swing at that endpoint.
 * 9. A distance cycle reaches its last toe-off turn at the start of a hold.
 *    The next touchdown is unreachable, so the foot keeps its only plant.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the stance windows, the neutral point, the swing's quintic and lift, curved and sloped carriers, the mirror, translation and order properties, a stopped cycle and every refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `plan` on literal carriers, constant-frequency planned cycles and grounds and reads the returned stances and samples directly. Reads `headPitch` at phases chosen independently of the stride plan.
 * @evidence contracts/development/testing.md#independent-expectations Stance times come from the cycle's literal frequency and start, plants from the hand-written carrier at each middle second, the 0.45 m lead from `v T_s / 2`, and the swing from the minimum-jerk polynomial and `sin(π u)` written out in the test.
 */
export function test_engine_motion_stride_plan(): void {
  const support: (turns: number) => number =
    AutoMovieEngineMotionStride.prepareHeadPitch("support", 12, 0.1875);
  const bob: (turns: number) => number =
    AutoMovieEngineMotionStride.prepareHeadPitch("bob", 12, 0.125);
  const lead: (turns: number) => number =
    AutoMovieEngineMotionStride.prepareHeadPitch("lead", 12, 0.6875);
  TestValidator.predicate(
    "support pitch peaks nose-up at lift-off and repeats twice per stride",
    nclose(support(3.1875), -12, 1e-12) &&
      nclose(support(3.4375), 12, 1e-12) &&
      nclose(support(3.25), -12 * Math.SQRT1_2, 1e-12),
  );
  TestValidator.predicate(
    "bob pitch follows the clock origin twice per stride",
    nclose(bob(0), -12, 1e-12) && nclose(bob(0.25), 12, 1e-12),
  );
  TestValidator.predicate(
    "lead pitch peaks nose-down at the leading touchdown once per stride",
    nclose(lead(-1.3125), 12, 1e-12) && nclose(lead(-0.8125), -12, 1e-12),
  );

  const speed: number = 1.5;
  // A 1 Hz stride cycle that started 10 s before the window: turns = t + 10,
  // so stance index K touches down at film second K − 10 + 0.25.
  const cycle: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.prepareFromTime({
      name: "stride",
      start: -10,
      frequency: 1,
    });
  const footfall: IAutoMovieMotionCycle.IFootfall = {
    effector: "foreLeft",
    touchdown: 0.25,
    duty: 0.6,
  };
  const straight: (t: number) => IAutoMovieTransform = (
    t: number,
  ): IAutoMovieTransform => frame(0, 0, speed * t, 0);
  const base: IAutoMovieMotionStride.IProps = {
    carrier: straight,
    mount: { x: 0.2, y: 0.9, z: 0.3 },
    cycle,
    footfall,
    lift: 0.08,
    start: 0,
    end: 4,
  };

  // 1. Stance windows and the neutral point.
  const walk: IAutoMovieMotionStride.IPlan = planned(base);
  TestValidator.predicate(
    "stances from the one in progress at the start to the one after the last swing",
    JSON.stringify(
      walk.stances.map((s: IAutoMovieMotionStride.IStance): number => s.index),
    ) === JSON.stringify([9, 10, 11, 12, 13, 14]),
  );
  for (const stance of walk.stances) {
    const k: number = stance.index - 10;
    TestValidator.predicate(
      `stance ${k} window`,
      nclose(stance.start, k + 0.25, 1e-15) && nclose(stance.end, k + 0.85, 1e-15),
    );
    TestValidator.predicate(
      `stance ${k} plant leads the touchdown mount by v T_s / 2`,
      vclose(
        stance.position,
        { x: 0.2, y: 0, z: 0.3 + speed * (k + 0.25) + (speed * 0.6) / 2 },
        1e-12,
      ) && stance.heading === 0,
    );
  }

  // 2. Planted and swinging.
  const planted: IAutoMovieMotionStride.IFoot = walk.sample(0.5);
  TestValidator.predicate(
    "planted in stance 10 at 0.5 s",
    planted.planted &&
      walk.stances[planted.stance]!.index === 10 &&
      vclose(planted.position, walk.stances[1]!.position, 0),
  );
  const from: IAutoMovieMotionStride.IStance = walk.stances[1]!;
  const to: IAutoMovieMotionStride.IStance = walk.stances[2]!;
  for (const t of [0.9, 1.05, 1.2]) {
    const u: number = (t - 0.85) / 0.4;
    const share: number = 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
    const foot: IAutoMovieMotionStride.IFoot = walk.sample(t);
    TestValidator.predicate(
      `swing at ${t} s`,
      !foot.planted &&
        nclose(foot.swing, u, 1e-12) &&
        vclose(
          foot.position,
          {
            x: 0.2,
            y: 0.08 * Math.sin(Math.PI * u),
            z: 1.125 + 1.5 * share,
          },
          1e-12,
        ),
    );
  }
  TestValidator.predicate(
    "the apex is the lift at mid-swing",
    nclose(walk.sample(1.05).position.y, 0.08, 1e-15),
  );
  TestValidator.predicate(
    "lift-off and touchdown are continuous",
    vclose(walk.sample(0.85 + 1e-9).position, from.position, 1e-6) &&
      vclose(walk.sample(1.25 - 1e-9).position, to.position, 1e-6),
  );
  TestValidator.predicate(
    "reads clamp to the window",
    JSON.stringify(walk.sample(-3)) === JSON.stringify(walk.sample(0)) &&
      JSON.stringify(walk.sample(9)) === JSON.stringify(walk.sample(4)),
  );

  // 3. A circular path on a sloped ground.
  const radius: number = 5;
  const rate: number = 0.3;
  function circle(t: number): IAutoMovieTransform {
    const heading: number = rate * t;
    return frame(
      radius - radius * Math.cos(heading),
      0,
      radius * Math.sin(heading),
      heading,
    );
  }
  const slope: IAutoMovieMotionGround = {
    height: (x: number, z: number): number => 0.1 * x + 0.05 * z,
  };
  const curved: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    carrier: circle,
    ground: slope,
  });
  for (const stance of curved.stances) {
    const middle: number = (stance.start + stance.end) / 2;
    const heading: number = rate * middle;
    const c: number = Math.cos(heading);
    const s: number = Math.sin(heading);
    const x: number = radius - radius * c + c * 0.2 + s * 0.3;
    const z: number = radius * s - s * 0.2 + c * 0.3;
    TestValidator.predicate(
      `curved stance ${stance.index} plant`,
      vclose(stance.position, { x, y: 0.1 * x + 0.05 * z, z }, 1e-12) &&
        nclose(stance.heading, (heading * 180) / Math.PI, 1e-10),
    );
  }

  // 4. Mirror, translation and read order.
  const mirrored: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    carrier: (t: number): IAutoMovieTransform => {
      const heading: number = -rate * t;
      return frame(
        -(radius - radius * Math.cos(-heading)),
        0,
        radius * Math.sin(-heading),
        heading,
      );
    },
    mount: { x: -0.2, y: 0.9, z: 0.3 },
  });
  const turned: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    carrier: circle,
  });
  mirrored.stances.forEach(
    (stance: IAutoMovieMotionStride.IStance, i: number): void => {
      const other: IAutoMovieMotionStride.IStance = turned.stances[i]!;
      TestValidator.predicate(
        `mirrored stance ${stance.index}`,
        vclose(
          stance.position,
          { x: -other.position.x, y: other.position.y, z: other.position.z },
          1e-12,
        ) && nclose(stance.heading, -other.heading, 1e-12),
      );
    },
  );
  const moved: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    carrier: (t: number): IAutoMovieTransform => {
      const placed: IAutoMovieTransform = circle(t);
      return {
        ...placed,
        translation: {
          x: placed.translation.x + 3,
          y: placed.translation.y + 0.5,
          z: placed.translation.z - 2,
        },
      };
    },
    ground: { height: (): number => 0.5 },
  });
  moved.stances.forEach(
    (stance: IAutoMovieMotionStride.IStance, i: number): void => {
      const other: IAutoMovieMotionStride.IStance = turned.stances[i]!;
      TestValidator.predicate(
        `translated stance ${stance.index}`,
        vclose(
          stance.position,
          {
            x: other.position.x + 3,
            y: other.position.y + 0.5,
            z: other.position.z - 2,
          },
          1e-12,
        ),
      );
    },
  );
  const times: number[] = Array.from(
    { length: 97 },
    (_: unknown, i: number): number => i / 24,
  );
  const sequential: string[] = times.map((t: number): string =>
    JSON.stringify(curved.sample(t)),
  );
  const shuffled: number[] = times
    .map((_: number, i: number): number => (i * 37) % times.length)
    .concat([5, 5, 0, 96]);
  TestValidator.predicate(
    "shuffled and repeated reads agree bitwise",
    shuffled.every(
      (i: number): boolean =>
        JSON.stringify(curved.sample(times[i]!)) === sequential[i],
    ),
  );

  // 5. A cycle that stops at 3.5 s leaves stance 13, touched down at 3.25 s,
  // planted for good, under the mount at the middle of 3.25 s to the window's
  // end, and starts no later stance.
  const stopped: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    cycle: AutoMovieEngineMotionCycle.prepareFromTime({
      name: "stride",
      start: -10,
      end: 3.5,
      frequency: 1,
    }),
  });
  const halted: IAutoMovieMotionStride.IStance =
    stopped.stances[stopped.stances.length - 1]!;
  TestValidator.predicate(
    "a stopped cycle keeps its last foot planted",
    halted.index === 13 &&
      halted.end === Infinity &&
      vclose(
        halted.position,
        { x: 0.2, y: 0, z: 0.3 + speed * ((3.25 + 4) / 2) },
        1e-12,
      ) &&
      stopped.sample(3.9).planted,
  );
  const endingAtLift: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    footfall: { ...footfall, duty: 0.5 },
    start: 0.25,
    end: 0.75,
  });
  const lifting: IAutoMovieMotionStride.IFoot = endingAtLift.sample(0.75);
  TestValidator.predicate(
    "the window endpoint belongs to the swing that starts there",
    endingAtLift.stances.length === 2 &&
      endingAtLift.stances[1]!.start === 1.25 &&
      !lifting.planted &&
      lifting.stance === 0 &&
      nclose(lifting.swing, 0, 1e-12) &&
      vclose(lifting.position, { x: 0.2, y: 0, z: 1.05 }, 1e-12),
  );
  const held: IAutoMovieMotionStride.IPlan = planned({
    ...base,
    cycle: AutoMovieEngineMotionCycle.prepareFromDistance({
      name: "hold after braking",
      profile: AutoMovieEngineMotionTrajectory.speedProfile({
        start: 2,
        speed: 1,
        deceleration: 1,
        stretches: [
          { kind: "seconds", duration: 1, speed: 0 },
          { kind: "seconds", duration: 1, speed: 0 },
        ],
      }),
      strides: [{ speed: 0, length: 1 }],
    }),
    carrier: (t: number): IAutoMovieTransform => {
      const elapsed: number = Math.min(1, Math.max(0, t - 2));
      return frame(0, 0, elapsed - elapsed ** 2 / 2, 0);
    },
    footfall: { ...footfall, touchdown: 0, duty: 0.5 },
    start: 2,
    end: 4,
  });
  TestValidator.predicate(
    "the final turn is first reached at 3 s, before the hold ends at 4 s",
    held.stances.length === 1 &&
      held.stances[0]!.start === 2 &&
      held.stances[0]!.end === 3 &&
      held.sample(4).planted &&
      vclose(held.sample(4).position, { x: 0.2, y: 0, z: 0.675 }, 1e-12),
  );

  // 6. Refusals.
  for (const [name, props] of [
    ["a zero duty factor", { ...base, footfall: { ...footfall, duty: 0 } }],
    ["a unit duty factor", { ...base, footfall: { ...footfall, duty: 1 } }],
    [
      "a unit touchdown share",
      { ...base, footfall: { ...footfall, touchdown: 1 } },
    ],
    [
      "a negative touchdown share",
      { ...base, footfall: { ...footfall, touchdown: -0.25 } },
    ],
    ["a negative lift", { ...base, lift: -0.1 }],
    ["a reversed window", { ...base, start: 2, end: 1 }],
  ] as const)
    TestValidator.predicate(
      `${name} is refused`,
      AutoMovieEngineMotionStride.preparePlan(props).success === false,
    );
}

/*
 * A unit-scale frame at a position, turned by a heading about +Y, radians.
 */
function frame(
  x: number,
  y: number,
  z: number,
  heading: number,
): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: Math.sin(heading / 2), z: 0, w: Math.cos(heading / 2) },
    scale: { x: 1, y: 1, z: 1 },
  };
}

/*
 * The plan of an admitted stride.
 */
function planned(
  props: IAutoMovieMotionStride.IProps,
): IAutoMovieMotionStride.IPlan {
  const result: IAutoMovieMotionStride.ISuccess | IAutoMovieMotionStride.IFailure =
    AutoMovieEngineMotionStride.preparePlan(props);
  if (result.success === false) throw new Error(result.reason);
  return result.value;
}
