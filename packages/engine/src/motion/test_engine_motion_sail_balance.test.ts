import { AutoMovieEngineMotionSail } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * Checks sail equilibrium, a timed tack and flat-bottom planing.
 *
 * Scenarios:
 * 1. A following wind balances forward resistance with a level hull.
 * 2. A symmetric tack passes head to wind halfway through its time.
 * 3. A flat bottom places the centre of pressure beneath the mass.
 * 4. A higher resting draft increases reported rise by the same amount.
 * 5. An aft centre exceeds the published flat-bottom porpoising threshold.
 */
export function test_engine_motion_sail_balance(): void {
  const boat: AutoMovieEngineMotionSail.ISail = {
    hull: {
      mass: 900,
      length: 6,
      beam: 2,
      wetted: 12,
      metacentre: 1,
      keel: 1,
      depth: 1,
      vanishing: 75,
    },
    sails: [{ area: 10, height: 3 }],
    wind: { x: 0, y: 0, z: 8 },
    heading: 0,
  };
  const run = AutoMovieEngineMotionSail.steady(boat);
  if (!run.success) throw new Error(run.fix);
  assert.ok(run.value.speed > 0 && run.value.speed < 8, "following wind drives ahead");
  assert.ok(nclose(run.value.heel, 0, 1e-9), "level downwind");
  assert.ok(
    nclose(run.value.force.z, 48 * run.value.speed ** 2, 1e-8),
    "sail drive balances wetted drag",
  );
  const turn = AutoMovieEngineMotionSail.turn({
    before: { ...boat, heading: 130 },
    heading: 230,
    start: 3,
    rate: 10,
    acceleration: 5,
  });
  if (!turn.success) throw new Error(turn.fix);
  assert.deepEqual(turn.value.type, "tack", "bow passes through wind");
  assert.ok(nclose(turn.value.crossing, 9, 1e-8), "symmetric crossing");
  assert.ok(nclose(turn.value.at(9).heel, 0, 1e-8), "upright crossing");
  const planing: AutoMovieEngineMotionSail.IPlane = {
    mass: 600,
    beam: 2,
    centre: 2,
    speed: 16,
    deadrise: 0,
    draft: 0.4,
  };
  const plane = AutoMovieEngineMotionSail.plane(planing);
  if (!plane.success) throw new Error(plane.fix);
  const length = plane.value.wetted;
  const centre =
    length * (0.75 - 1 / ((5.21 * 16 ** 2 * 2) / (9.81 * length ** 2) + 2.39));
  assert.ok(nclose(centre, 2, 1e-8), "pressure supports the mass at its centre");
  const deeper = AutoMovieEngineMotionSail.plane({ ...planing, draft: 0.65 });
  if (!deeper.success) throw new Error(deeper.fix);
  assert.ok(
    nclose(deeper.value.rise - plane.value.rise, 0.25, 1e-12) &&
    deeper.value.trim === plane.value.trim &&
    deeper.value.wetted === plane.value.wetted,
    "the same running attitude rises farther from a deeper static waterline",
  );
  const invalidDraft = AutoMovieEngineMotionSail.plane({
    ...planing,
    draft: NaN,
  });
  assert.ok(
    !invalidDraft.success && invalidDraft.axis === "draft",
    "a non-finite static draft is refused",
  );
  const unstable = AutoMovieEngineMotionSail.plane({
    mass: (0.08 * 0.5 * 1000 * 16 ** 2 * 2 ** 2) / 9.81,
    beam: 2,
    centre: 0.5,
    speed: 16,
    deadrise: 0,
    draft: 0.4,
  });
  assert.deepEqual(
    unstable.success ? "admitted" : unstable.type,
    "porpoise",
    "unstable trim at chart abscissa 0.2",
  );
}
