import type {
  IAutoMovieMotionGround,
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "@automovie/interface";
import { AutoMovieMotionWave } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/** Verifies wave geometry, seed replay and admission through the public surface. */
export function test_motions_entity_wave(): void {
  gerstner();
  seeded();
  refusals();
}

/**
 * Publish the authored ocean as a world surface, a particle path and a support.
 *
 * Scenarios:
 * 1. A 90-degree phase puts the crest at z = -1 m at second zero.
 * 2. Half a wavelength farther along +Z, the trough is below still water.
 * 3. A mesh point at the crest and the bound support share its world height.
 */
function gerstner(): void {
  const ocean = AutoMovieMotionWave.ocean({
    type: "gerstner",
    level: 2,
    waves: [
      {
        amplitude: 0.4,
        direction: { x: 0, y: 0, z: 1 },
        length: 4,
        steepness: 0.25,
        phase: 90,
      },
    ],
  });
  if (!ocean.success) throw new Error(ocean.fix);
  const ground: IAutoMovieMotionGround = ocean.value.ground(0);

  TestValidator.predicate(
    "authored crest at the phase-selected world point",
    nclose(ocean.value.at(3, -1, 0).height, 2.4, 1e-9),
  );
  TestValidator.predicate(
    "authored trough half a wavelength downwave",
    nclose(ocean.value.at(3, 1, 0).height, 1.6, 1e-9),
  );
  TestValidator.predicate(
    "mesh crest remains at the authored rest point in XZ",
    vclose(ocean.value.particle(3, -1, 0), { x: 3, y: 2.4, z: -1 }, 1e-9),
  );
  TestValidator.predicate(
    "support at second zero carries the same crest and trough",
    nclose(ground.height(3, -1), 2.4, 1e-9) &&
      nclose(ground.height(3, 1), 1.6, 1e-9),
  );
}

/**
 * Replay a seeded sea without depending on the order of film reads.
 *
 * Scenarios:
 * 1. Sample three distinct film seconds at one world point.
 * 2. Bind support at seconds zero and three, then revisit both out of order.
 * 3. Revisit all surface reads in reverse and repeat with a fresh equal seed.
 * 4. A different seed changes the water at the same point and second.
 */
function seeded(): void {
  const sea: IAutoMovieWaterSurfaceSea = {
    type: "sea",
    seed: "wind",
    shortest: 2,
    level: 3,
    wind: { x: 4, y: 0, z: 0 },
  };
  const ocean = AutoMovieMotionWave.ocean(sea);
  const repeat = AutoMovieMotionWave.ocean({ ...sea });
  const alternate = AutoMovieMotionWave.ocean({ ...sea, seed: "gust" });
  if (!ocean.success || !repeat.success || !alternate.success)
    throw new Error("All three seas should prepare.");

  const seconds: readonly number[] = [0, 1.5, 3];
  const forward = seconds.map((t) => ocean.value.at(2, -1, t));
  TestValidator.predicate(
    "the film clock moves the sea at a fixed world point",
    !nclose(forward[0]!.height, forward[2]!.height, 1e-9),
  );
  const firstGround: IAutoMovieMotionGround = ocean.value.ground(0);
  const lastGround: IAutoMovieMotionGround = ocean.value.ground(3);
  TestValidator.predicate(
    "each support keeps its own bound film second",
    nclose(lastGround.height(2, -1), forward[2]!.height, 1e-9) &&
      nclose(firstGround.height(2, -1), forward[0]!.height, 1e-9),
  );
  for (let i: number = seconds.length - 1; i >= 0; --i) {
    const second: number = seconds[i]!;
    const expected = forward[i]!;
    const reverse = ocean.value.at(2, -1, second);
    const reseeded = repeat.value.at(2, -1, second);
    TestValidator.predicate(
      `water fields replay at film second ${second}`,
      nclose(reverse.height, expected.height, 1e-9) &&
        vclose(reverse.normal, expected.normal, 1e-9) &&
        vclose(reverse.velocity, expected.velocity, 1e-9) &&
        nclose(reseeded.height, expected.height, 1e-9) &&
        vclose(reseeded.normal, expected.normal, 1e-9) &&
        vclose(reseeded.velocity, expected.velocity, 1e-9),
    );
  }
  TestValidator.predicate(
    "changing the seed changes the wave at a fixed second",
    !nclose(alternate.value.at(2, -1, 3).height, forward[2]!.height, 1e-9),
  );
}

/**
 * Preserve the wave engine's preparation refusals at the template entry.
 *
 * Scenarios:
 * 1. An empty authored sea is refused, and one wave is admitted.
 * 2. A total steepness of one is refused, and a sum just below one is admitted.
 * 3. A zero mode count reports a minimum of one, which is admitted.
 */
function refusals(): void {
  const wave: IAutoMovieWaterSurfaceGerstner.IWave = {
    amplitude: 0.2,
    direction: { x: 1, y: 0, z: 0 },
    length: 4,
    steepness: 0.5,
  };
  const authored: IAutoMovieWaterSurfaceGerstner = {
    type: "gerstner",
    level: 0,
    waves: [wave],
  };
  const seeded: IAutoMovieWaterSurfaceSea = {
    type: "sea",
    level: 0,
    wind: { x: 4, y: 0, z: 0 },
    shortest: 2,
    seed: "wind",
    count: 1,
  };

  for (const [admit, reject, type, axis] of [
    [authored, { ...authored, waves: [] }, "waves", "waves"],
    [
      { ...authored, waves: [wave, { ...wave, steepness: 0.499 }] },
      { ...authored, waves: [wave, wave] },
      "steepness",
      "waves[1].steepness",
    ],
    [seeded, { ...seeded, count: 0 }, "spectrum", "count"],
  ] as const) {
    TestValidator.predicate(`${axis} admits the valid input`, () =>
      AutoMovieMotionWave.ocean(admit).success,
    );
    const refusal = AutoMovieMotionWave.ocean(reject);
    TestValidator.predicate(
      `${axis} reports the invalid input`,
      !refusal.success &&
        refusal.type === type &&
        refusal.axis === axis &&
        refusal.fix.length > 0 &&
        (type !== "spectrum" ||
          (refusal.feasible?.type === "range" && refusal.feasible.minimum === 1)),
    );
  }
}
