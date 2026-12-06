import {
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionStride,
} from "@automovie/engine";
import type {
  IAutoMovieMotionGround,
  IAutoMovieMotionStride,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Both stride entry points prepare the same holding sole on uneven ground.
 *
 * Scenarios:
 *
 * 1. A 20 cm ledge crosses the nominal sole. The lower ramp slips, so both
 *    stride plans plant 4 mm onto the upper 10 degree ramp at fixed times.
 * 2. Shuffled reads hold the new plants and swing between them without
 *    re-reading terrain or the carrier.
 * 3. A zero-radius sole across the ledge refuses in both entry points.
 * 4. The resolved height of a flat contact puts it outside a tilted
 *    carrier's leg range.
 * 5. A 20 cm search stops after 4,096 sites and reports that the grid is
 *    unresolved. Author spacing reaches the nearest holding contact.
 * 6. A smaller disk tests all its sites and reports that none hold.
 * 7. Spacing below the film refinement resolution is refused before a trial.
 */
export function test_engine_motion_stride_foothold(): void {
  const radians: number = Math.PI / 18;
  const gradient: number = Math.tan(radians);
  const normal: IAutoMovieVector3 = {
    x: -Math.sin(radians),
    y: Math.cos(radians),
    z: 0,
  };
  let groundReads: number = 0;
  let carrierReads: number = 0;
  function height(x: number): number {
    ++groundReads;
    return x * gradient + (x < 0 ? 0 : 0.2);
  }
  const ground: IAutoMovieMotionGround = {
    height,
    sample: (x: number): IAutoMovieWorldGroundSample => ({
      height: height(x),
      normal,
    }),
    friction: (x: number): number => (x < 0 ? 0 : 1),
  };
  function carrier(t: number): IAutoMovieTransform {
    ++carrierReads;
    return {
      translation: { x: 0, y: 0, z: t },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    };
  }
  const base: IAutoMovieMotionStride.IProps = {
    carrier,
    mount: { x: 0, y: 0, z: 0 },
    start: 0,
    end: 1.25,
    lift: 0.1,
    cycle: AutoMovieEngineMotionCycle.prepareFromTime({
      name: "stride",
      start: 0,
      frequency: 1,
    }),
    footfall: { effector: "foreLeft", touchdown: 0, duty: 0.5 },
    ground,
  };
  const foothold: IAutoMovieMotionStride.IFootholdSearch = {
    radius: 0.005,
    sole: [
      { x: -0.004, y: 0, z: -0.01 },
      { x: 0.004, y: 0, z: -0.01 },
      { x: -0.004, y: 0, z: 0.01 },
      { x: 0.004, y: 0, z: 0.01 },
    ],
  };
  const stances: readonly IAutoMovieMotionStride.IWindow[] = [
    { start: 0, end: 0.5 },
    { start: 1, end: 1.5 },
  ];
  const cyclic: ReturnType<typeof AutoMovieEngineMotionStride.preparePlan> =
    AutoMovieEngineMotionStride.preparePlan({ ...base, foothold });
  const authored: ReturnType<typeof AutoMovieEngineMotionStride.preparePlace> =
    AutoMovieEngineMotionStride.preparePlace({ ...base, foothold, stances });
  if (!cyclic.success) throw new Error(cyclic.reason);
  if (!authored.success) throw new Error(authored.reason);

  const groundCount: number = groundReads;
  const carrierCount: number = carrierReads;
  const y: number = 0.2 + 0.004 * gradient;
  for (const plan of [cyclic.value, authored.value]) {
    TestValidator.equals(
      "keeps exactly two timed stances",
      plan.stances.length,
      2,
    );
    for (const [index, window] of stances.entries()) {
      const stance: IAutoMovieMotionStride.IStance = plan.stances[index]!;
      TestValidator.predicate(
        "the sole plants on the upper ramp at its original stance times",
        stance.index === index &&
          nclose(stance.start, window.start, 1e-12) &&
          nclose(stance.end, window.end, 1e-12) &&
          vclose(stance.position, { x: 0.004, y, z: 0.25 + index }, 1e-12) &&
          stance.normal !== null &&
          stance.normal !== undefined &&
          vclose(stance.normal, normal, 1e-12),
      );
    }
    for (const t of [1.25, 0.75, 0, 0.75]) {
      const foot: IAutoMovieMotionStride.IFoot = plan.sample(t);
      const swing: boolean = t === 0.75;
      TestValidator.predicate(
        "a shuffled read uses the relocated plants as its swing endpoints",
        foot.planted === !swing &&
          vclose(foot.position, { x: 0.004, y: y + (swing ? 0.1 : 0), z: t || 0.25 }, 1e-12),
      );
    }
  }
  TestValidator.equals(
    "sampling never reads terrain",
    groundReads,
    groundCount,
  );
  TestValidator.equals(
    "sampling never reads the carrier",
    carrierReads,
    carrierCount,
  );

  const fixed: IAutoMovieMotionStride.IFootholdSearch = {
    ...foothold,
    radius: 0,
  };
  for (const attempt of [
    AutoMovieEngineMotionStride.preparePlan({ ...base, foothold: fixed }),
    AutoMovieEngineMotionStride.preparePlace({ ...base, foothold: fixed, stances }),
  ])
    TestValidator.predicate(
      "a supported centre with the sole over the ledge gives a stance refusal",
      !attempt.success &&
        attempt.reason.includes("stance 0 at 0 s") &&
        attempt.reason.includes("clearance under the whole sole"),
    );

  const tilted: ReturnType<typeof AutoMovieEngineMotionStride.preparePlace> =
    AutoMovieEngineMotionStride.preparePlace({
      ...base,
      carrier: (t: number): IAutoMovieTransform => ({
        ...carrier(t),
        rotation: {
          x: 0,
          y: 0,
          z: Math.sin(Math.PI / 12),
          w: Math.cos(Math.PI / 12),
        },
      }),
      ground: {
        height: (): number => 0.2,
        normal: (): IAutoMovieVector3 => ({ x: 0, y: 1, z: 0 }),
      },
      range: {
        nominal: { x: 0, y: 0, z: 0 },
        deviation: { x: 0.01, y: 1, z: 1 },
      },
      foothold: fixed,
      stances,
    });
  TestValidator.predicate(
    "a 20 cm rise moves 10 cm along the rolled carrier's local x axis",
    !tilted.success && tilted.reason.includes("outside the stance range"),
  );

  let trials: number = 0;
  const bounded: IAutoMovieMotionStride.IPlace = {
    ...base,
    stances: [stances[0]!],
    ground: {
      height: (): number => 0,
      sample: (x: number): IAutoMovieWorldGroundSample => {
        ++trials;
        return {
          height: 0,
          normal: Math.abs(x) >= 0.115 ? { x: 0, y: 1, z: 0 } : null,
        };
      },
    },
  };
  const broad: IAutoMovieMotionStride.IFootholdSearch = {
    ...foothold,
    radius: 0.2,
  };
  const unresolved: ReturnType<typeof AutoMovieEngineMotionStride.preparePlace> =
    AutoMovieEngineMotionStride.preparePlace({ ...bounded, foothold: broad });
  TestValidator.predicate(
    "remaining sites give an unresolved search after exactly 4,096 trials",
    !unresolved.success &&
      unresolved.reason.includes("foothold search unresolved") &&
      trials === 4_096,
  );

  const spaced: ReturnType<typeof AutoMovieEngineMotionStride.preparePlace> =
    AutoMovieEngineMotionStride.preparePlace({
      ...bounded,
      foothold: { ...broad, spacing: 0.02 },
    });
  TestValidator.predicate(
    "the declared spacing reaches the nearest support and breaks the tie by x",
    spaced.success &&
      vclose(spaced.value.stances[0]!.position, { x: -0.12, y: 0, z: 0.25 }, 1e-12),
  );

  trials = 0;
  const exhausted: ReturnType<typeof AutoMovieEngineMotionStride.preparePlace> =
    AutoMovieEngineMotionStride.preparePlace({
      ...bounded,
      foothold: { ...broad, radius: 0.002 },
    });
  TestValidator.predicate(
    "the two-interval disk reports complete failure after trialling all 13 sites",
    !exhausted.success &&
      exhausted.reason.includes("no holding foothold found at the sampled sites") &&
      trials === 13,
  );

  trials = 0;
  const invalidSearches: readonly [
    string,
    Partial<IAutoMovieMotionStride.IFootholdSearch>,
  ][] = [
    ["spacing", { spacing: 0.0005 }],
    ["radius", { radius: -1 }],
    ["radius", { radius: Infinity }],
  ];
  for (const [axis, patch] of invalidSearches) {
    const invalid = AutoMovieEngineMotionStride.preparePlace({
      ...bounded,
      foothold: { ...broad, ...patch },
    });
    TestValidator.predicate(
      `invalid foothold ${axis} is refused before querying terrain`,
      !invalid.success &&
        invalid.reason.includes(`foothold ${axis}`) &&
        trials === 0,
    );
  }
}
