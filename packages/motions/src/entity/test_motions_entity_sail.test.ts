import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieMotionSail } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../test/src/features/internal/nclose";

const BOAT = {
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
  heading: 154,
} as const satisfies Parameters<typeof AutoMovieMotionSail.steady>[0];

/**
 * Pins the public choice between drawing, luffing and excessive heel.
 *
 * Scenarios
 *
 * 1. With a 25° luff limit, 26° off the wind draws and 24° refuses.
 * 2. A loaded sail at the drawing heading exceeds a zero heel limit.
 * 3. Removing the only sail refuses the sail configuration.
 */
export function test_motions_entity_sail(): void {
  steady();
  turn();
  plane();
  wake();
}

function steady(): void {
  const drawing = AutoMovieMotionSail.steady(BOAT);
  if (!drawing.success) throw new Error(drawing.fix);
  TestValidator.predicate(
    "drawing sail drives forward with heel on the matching side",
    drawing.value.speed > 0 &&
      drawing.value.heel > 0 &&
      drawing.value.boom < 0,
  );

  const luff = AutoMovieMotionSail.steady({ ...BOAT, heading: 156 });
  TestValidator.predicate(
    "luff reports a feasible heading range",
    !luff.success &&
      luff.type === "luff" &&
      luff.axis === "heading" &&
      luff.feasible?.type === "range" &&
      luff.feasible.minimum !== null &&
      luff.feasible.maximum !== null &&
      nclose(luff.feasible.maximum - luff.feasible.minimum, 310),
  );

  const capsize = AutoMovieMotionSail.steady({
    ...BOAT,
    hull: { ...BOAT.hull, vanishing: 0 },
  });
  TestValidator.predicate(
    "heel beyond the hull limit refuses the sail load",
    !capsize.success && capsize.type === "capsize" && capsize.axis === "sails",
  );

  const empty = AutoMovieMotionSail.steady({ ...BOAT, sails: [] });
  TestValidator.predicate(
    "a steady plan requires a sail",
    !empty.success && empty.type === "size" && empty.axis === "sails",
  );
}

/**
 * Pins bow and stern crossings on a shared film clock.
 *
 * Scenarios
 *
 * 1. Two symmetric 100° turns start at second 3, cross at 9 and end at 15.
 * 2. The boom changes side and the crossing reads identically out of order.
 * 3. Two drawing headings on the same side of the wind refuse the turn.
 * 4. The same tack passes at 10 deg/s and exceeds the heel limit at 100 deg/s.
 */
function turn(): void {
  const turns = [
    { type: "tack", from: 130, to: 230, through: 180 },
    { type: "jibe", from: -50, to: 50, through: 0 },
  ] as const;
  for (const turn of turns) {
    const prepared = AutoMovieMotionSail.turn({
      before: { ...BOAT, heading: turn.from },
      heading: turn.to,
      start: 3,
      rate: 10,
      acceleration: 5,
    });
    if (!prepared.success) throw new Error(prepared.fix);
    const plan = prepared.value;
    TestValidator.equals("crossing type", plan.type, turn.type);
    // Each ramp takes two seconds and covers 10°. The middle 80° takes eight.
    TestValidator.predicate(
      "crossing and end use film seconds",
      nclose(plan.crossing, 9, 1e-8) && nclose(plan.end, 15, 1e-8),
    );

    const crossing = plan.at(plan.crossing);
    const exit = plan.at(plan.end);
    const entry = plan.at(3);
    const replay = plan.at(plan.crossing);
    TestValidator.predicate(
      "the boom crosses between the authored headings",
      nclose(entry.heading, turn.from) &&
        nclose(exit.heading, turn.to) &&
        entry.tack !== exit.tack &&
        entry.boom * exit.boom < 0 &&
        nclose(crossing.heading, turn.through, 1e-7) &&
        nclose(crossing.boom, 0, 1e-7),
    );
    TestValidator.predicate(
      "crossing replays after a later and an earlier read",
      nclose(replay.heading, crossing.heading, 1e-12) &&
        nclose(replay.boom, crossing.boom, 1e-12) &&
        nclose(replay.heel, crossing.heel, 1e-12) &&
        replay.tack === crossing.tack,
    );
  }

  const sameSide = AutoMovieMotionSail.turn({
    before: { ...BOAT, heading: 130 },
    heading: 140,
    start: 3,
    rate: 10,
    acceleration: 5,
  });
  TestValidator.predicate(
    "a heading change short of a crossing is refused",
    !sameSide.success && sameSide.type === "luff" && sameSide.axis === "heading",
  );

  const limited = {
    before: { ...BOAT, heading: 130, hull: { ...BOAT.hull, vanishing: 4 } },
    heading: 230,
    start: 3,
    rate: 10,
    acceleration: 100,
  };
  const slower = AutoMovieMotionSail.turn(limited);
  if (!slower.success) throw new Error(slower.fix);
  const faster = AutoMovieMotionSail.turn({ ...limited, rate: 100 });
  TestValidator.predicate(
    "a faster tack refuses on the turn rate",
    !faster.success && faster.type === "capsize" && faster.axis === "rate",
  );
}

/**
 * Pins the static waterline datum and the planing admission diagnostics.
 *
 * Scenarios
 *
 * 1. Measured and equilibrium draft both provide the datum for rise.
 * 2. A negative depth refuses on the draft axis.
 * 3. The same hull refuses a speed below its planing range.
 * 4. Moving the mass aft in the chart range refuses an unstable trim.
 */
function plane(): void {
  const hull = { mass: 600, beam: 2, centre: 2, speed: 16, deadrise: 0 };
  const equilibrium = AutoMovieMotionSail.plane({
    ...hull,
    draft: 0.1,
  });
  const measured = AutoMovieMotionSail.plane({
    ...hull,
    draft: 0.15,
  });
  if (!equilibrium.success) throw new Error(equilibrium.fix);
  if (!measured.success) throw new Error(measured.fix);
  TestValidator.predicate(
    "another static datum changes the reference for rise by 5 cm",
    nclose(measured.value.rise - equilibrium.value.rise, 0.05, 1e-12) &&
      nclose(measured.value.trim, equilibrium.value.trim, 1e-12),
  );

  const invalid = AutoMovieMotionSail.plane({
    ...hull,
    draft: -0.01,
  });
  TestValidator.predicate(
    "a negative static depth gives the engine's size refusal",
    !invalid.success && invalid.type === "size" && invalid.axis === "draft",
  );

  const tooSlow = AutoMovieMotionSail.plane({
    ...hull,
    speed: 2,
    draft: 0.15,
  });
  TestValidator.predicate(
    "the low-speed refusal retains a feasible range",
    !tooSlow.success &&
      tooSlow.type === "speed" &&
      tooSlow.axis === "speed" &&
      tooSlow.feasible?.type === "range" &&
      tooSlow.feasible.minimum !== null &&
      tooSlow.feasible.maximum !== null &&
      tooSlow.feasible.minimum > 2 &&
      tooSlow.feasible.minimum < hull.speed &&
      hull.speed < tooSlow.feasible.maximum,
  );

  const loaded: Parameters<typeof AutoMovieMotionSail.plane>[0] = {
    ...hull,
    mass: 4175,
    centre: 4,
    draft: 0.4,
  };
  const forward = AutoMovieMotionSail.plane(loaded);
  if (!forward.success) throw new Error(forward.fix);
  const aft = AutoMovieMotionSail.plane({ ...loaded, centre: 0.5 });
  TestValidator.predicate(
    "the aft centre of mass yields a porpoising refusal",
    !aft.success && aft.type === "porpoise" && aft.axis === "centre",
  );
}

/**
 * Pins the wake reader's hull frame and the low-speed fade boundary.
 *
 * Scenarios
 *
 * 1. A reader sees a positive bow crest and replays it after an astern read.
 * 2. The same hull switches from flat at 0.4 m/s to active above 0.4 m/s.
 */
function wake(): void {
  const bow: IAutoMovieVector3 = { x: 0, y: 0, z: 2.4 };
  const hull = { length: 3.8, height: 1.45 };
  const wake = AutoMovieMotionSail.prepareWake({ ...hull, speed: 5 });
  const crest: number = wake(bow);
  const astern: number = wake({ x: 1.5, y: 0, z: -3 });
  TestValidator.predicate(
    "the bow crest in metres replays after an astern read",
    crest > 0 && !nclose(crest, astern) && nclose(wake(bow), crest, 1e-12),
  );
  const calm = AutoMovieMotionSail.prepareWake({ ...hull, speed: 0.4 });
  const moving = AutoMovieMotionSail.prepareWake({ ...hull, speed: 0.41 });
  TestValidator.predicate(
    "still water gives way to the bow crest above the fade threshold",
    calm(bow) === 0 && moving(bow) > 0,
  );
}
