import {
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionStride,
} from "@automovie/engine";
import type {
  IAutoMovieMotionCycle,
  IAutoMovieMotionStride,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `AutoMovieEngineMotionStride.preparePlace` plants a limb at Raibert's neutral point
 * over stance windows given in film seconds and swings it between them.
 *
 * Scenarios:
 *
 * 1. A carrier walking straight at 1.5 m/s with stances 1-1.6 s, 2.2-2.8 s, and
 *    two at 3 s plants each foot under the mount at its stance's middle second
 *    (1.3 s, 2.5 s, 3 s, and 4 s, the middle of the last stance's part of the
 *    window ending at 5 s).
 * 2. Before the first stance the foot stands on its first plant; at the middle of
 *    a swing it is halfway between the plants at the lift height.
 * 3. Explicit steady windows and the corresponding gait match at landings,
 *    releases and mid-swings.
 * 4. Uneven windows release the plant at the exact lift-off second and take
 *    the next plant at touchdown.
 * 5. No window, a window that lifts before it lands, a window that lands before
 *    the last one lifts, a negative lift and a planned window that ends before
 *    it starts are refused.
 * 6. At a shared touchdown, the lasting stance owns the exact second after a
 *    zero-width stance at the same time.
 * 7. With a range of 0.5 m about 0.3 m ahead, a stance sweeping 0.45 m each way
 *    about the 0.5 m mount reaches 0.95 m at its touchdown, so it plants 0.15 m
 *    behind the neutral point, just inside the range's 0.8 m end. A range of 0.4
 *    m is shorter than the sweep and leaves the neutral point.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the neutral-point plants over given windows, the stand before the first window, the swing's midpoint, the agreement with `plan` and every refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Calls `place` and `plan` on a literal carrier and a constant-frequency cycle and reads the returned stances and samples.
 * @evidence contracts/development/testing.md#independent-expectations Plants are the carrier's literal position, 1.5 m/s times the middle second plus the mount's 0.5 m lead; a minimum-jerk share is one half at the swing's middle and `sin(pi / 2)` is 1.
 */
export function test_engine_motion_stride_place(): void {
  const carrier: (t: number) => IAutoMovieTransform = (
    t: number,
  ): IAutoMovieTransform => ({
    translation: { x: 0, y: 1, z: 1.5 * t },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  });
  const placed:
    | IAutoMovieMotionStride.ISuccess
    | IAutoMovieMotionStride.IFailure = AutoMovieEngineMotionStride.preparePlace(
      {
        carrier,
        mount: { x: 0.2, y: 0, z: 0.5 },
        stances: [
          { start: 1, end: 1.6 },
          { start: 2.2, end: 2.8 },
          { start: 3, end: 3 },
          { start: 3, end: Infinity },
        ],
        lift: 0.1,
        start: 0,
        end: 5,
      },
    );
  if (!placed.success) throw new Error(placed.reason);
  const plan: IAutoMovieMotionStride.IPlan = placed.value;
  TestValidator.predicate(
    "each plant is the mount at its stance's middle second",
    [1.3, 2.5, 3, 4].every(
      (middle: number, k: number): boolean =>
        nclose(plan.stances[k]!.position.z, 1.5 * middle + 0.5, 1e-12) &&
        nclose(plan.stances[k]!.position.x, 0.2, 1e-12) &&
        plan.stances[k]!.position.y === 0,
    ),
  );
  for (const [deviation, shift] of [
    [0.5, -0.15],
    [0.4, 0],
  ] as const) {
    let carrierReads: number = 0;
    const bounded:
      | IAutoMovieMotionStride.ISuccess
      | IAutoMovieMotionStride.IFailure = AutoMovieEngineMotionStride.preparePlace(
        {
          carrier: (t: number): IAutoMovieTransform => {
            ++carrierReads;
            return carrier(t);
          },
          mount: { x: 0.2, y: 0, z: 0.5 },
          stances: [{ start: 1, end: 1.6 }],
          lift: 0.1,
          range: {
            nominal: { x: 0.2, y: 0, z: 0.3 },
            deviation: { x: 0.1, y: 0, z: deviation },
          },
          start: 0,
          end: 5,
        },
      );
    if (!bounded.success) throw new Error(bounded.reason);
    const at: IAutoMovieVector3 = bounded.value.stances[0]!.position;
    TestValidator.predicate(
      `a ${deviation} m range plants ${shift} m off the neutral point (${at.z} m)`,
      nclose(at.x, 0.2, 1e-12) && nclose(at.z, 1.95 + 0.5 + shift, 1e-12),
    );
    const count: number = carrierReads;
    for (const t of [1.3, 1, 1.6, 1.3]) {
      TestValidator.predicate(
        "retains the bounded plant",
        vclose(
          bounded.value.sample(t).position,
          { x: 0.2, y: 0, z: 1.95 + 0.5 + shift },
          1e-12,
        ),
      );
    }
    TestValidator.equals(
      "reads eight grid nodes, the end and midpoint",
      count,
      10,
    );
    TestValidator.equals(
      "sampling makes no carrier reads",
      carrierReads,
      count,
    );
  }
  const before: IAutoMovieMotionStride.IFoot = plan.sample(0.5);
  TestValidator.predicate(
    "before the first stance the foot stands on its first plant",
    before.planted && before.position.z === plan.stances[0]!.position.z,
  );
  const swing: IAutoMovieMotionStride.IFoot = plan.sample(1.9);
  TestValidator.predicate(
    "mid-swing the foot is halfway between plants at the lift height",
    !swing.planted &&
      nclose(swing.position.z, 3.35, 1e-12) &&
      nclose(swing.position.y, 0.1, 1e-12),
  );
  const touchdown: IAutoMovieMotionStride.IFoot = plan.sample(3);
  TestValidator.predicate(
    "the lasting stance owns the exact shared touchdown",
    touchdown.planted &&
      touchdown.stance === 3 &&
      nclose(touchdown.position.z, 6.5, 1e-12),
  );

  const cycle: IAutoMovieMotionCycle.IPlanned =
    AutoMovieEngineMotionCycle.prepareFromTime({
      name: "stride",
      start: -10,
      frequency: 1,
    });
  const footfall: IAutoMovieMotionCycle.IFootfall = {
    effector: "foreLeft",
    touchdown: 0.25,
    duty: 0.5,
  };
  const steady:
    | IAutoMovieMotionStride.ISuccess
    | IAutoMovieMotionStride.IFailure = AutoMovieEngineMotionStride.preparePlan(
      {
        carrier,
        mount: { x: 0.2, y: 0, z: 0.5 },
        cycle,
        footfall,
        lift: 0.1,
        start: 0,
        end: 4,
      },
    );
  if (!steady.success) throw new Error(steady.reason);
  const windows:
    | IAutoMovieMotionStride.ISuccess
    | IAutoMovieMotionStride.IFailure = AutoMovieEngineMotionStride.preparePlace(
      {
        carrier,
        mount: { x: 0.2, y: 0, z: 0.5 },
        stances: [-1, 0, 1, 2, 3, 4].map(
          (cycle: number): IAutoMovieMotionStride.IWindow => ({
            start: cycle + 0.25,
            end: cycle + 0.75,
          }),
        ),
        lift: 0.1,
        start: 0,
        end: 4,
      },
    );
  if (!windows.success) throw new Error(windows.reason);
  for (const t of [0, 0.25, 0.5, 0.75, 1, 3.75, 4]) {
    const authored: IAutoMovieMotionStride.IFoot = windows.value.sample(t);
    const timed: IAutoMovieMotionStride.IFoot = steady.value.sample(t);
    TestValidator.predicate(
      `steady stance and swing at ${t} s`,
      authored.stance === timed.stance &&
        authored.planted === timed.planted &&
        nclose(authored.swing, timed.swing, 1e-12) &&
        nclose(authored.heading, timed.heading, 1e-12) &&
        vclose(authored.position, timed.position, 1e-12),
    );
  }

  const changing:
    | IAutoMovieMotionStride.ISuccess
    | IAutoMovieMotionStride.IFailure = AutoMovieEngineMotionStride.preparePlace(
      {
        carrier,
        mount: { x: 0.2, y: 0, z: 0.5 },
        stances: [
          { start: 0, end: 0.6 },
          { start: 1, end: 1.5 },
          { start: 1.8, end: 2.2 },
          { start: 2.5, end: 2.9 },
        ],
        lift: 0.1,
        start: 0,
        end: 3,
      },
    );
  if (!changing.success) throw new Error(changing.reason);
  for (const [t, planted, stance, z] of [
    [0.599, true, 0, 0.95],
    [0.6, false, 0, 0.95],
    [1, true, 1, 2.375],
    [1.5, false, 1, 2.375],
    [1.8, true, 2, 3.5],
    [2.2, false, 2, 3.5],
    [2.5, true, 3, 4.55],
    [2.9, true, 3, 4.55],
  ] as const) {
    const foot: IAutoMovieMotionStride.IFoot = changing.value.sample(t);
    TestValidator.predicate(
      `plant membership and endpoint at ${t} s`,
      foot.planted === planted &&
        foot.stance === stance &&
        nclose(foot.swing, 0, 1e-12) &&
        vclose(foot.position, { x: 0.2, y: 0, z }, 1e-12),
    );
  }

  const base: IAutoMovieMotionStride.IPlace = {
    carrier,
    mount: { x: 0, y: 0, z: 0 },
    stances: [{ start: 0, end: 1 }],
    lift: 0.1,
    start: 0,
    end: 2,
  };
  for (const [title, props] of [
    ["no window", { ...base, stances: [] }],
    [
      "a window lifting before it lands",
      { ...base, stances: [{ start: 1, end: 0.5 }] },
    ],
    [
      "a window landing before the last lifts",
      {
        ...base,
        stances: [
          { start: 0, end: 1 },
          { start: 0.8, end: 2 },
        ],
      },
    ],
    ["a negative lift", { ...base, lift: -0.1 }],
    ["a window ending before it starts", { ...base, end: -1 }],
  ] as const)
    TestValidator.predicate(
      `${title} is refused`,
      AutoMovieEngineMotionStride.preparePlace(props).success === false,
    );
}
