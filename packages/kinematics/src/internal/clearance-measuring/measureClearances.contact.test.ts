import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieRigSolid } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { viewPieces } from "../motion-measuring/viewPieces";
import { acceptStaged } from "../test/acceptStaged";
import { drawChain } from "../test/drawChain";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { measureClearances } from "./measureClearances";
import { prepareMovementGround } from "./prepareMovementGround";

/** Seconds at which the moving pad passes directly below the other centre. */
const MIDDLE = 0.6;

function sphere(radius: number, y: number): IAutoMovieRigSolid {
  return {
    kind: "sphere", id: "pad", material: "steel", radius,
    transform: { ...TRIAL_ORIGIN, position: { x: 0, y, z: 0 } },
  };
}

/**
 * Two spheres in a plane. The pad slides along Z or swings around X.
 * The other centre is on Y. A large displacement normal to the plane
 * leaves every difference in the plane exactly representable as before.
 */
function pass(radius: number, margin: number, short: number, arm: number, sign: number, x: number) {
  const pad = arm ? 0.008 : radius;
  const sum = radius + pad;
  const contact = sum + margin;
  const y = arm + contact - short;
  const rate = sign * (arm ? 100 : 2);
  const post = drawChain("post", [{ length: radius, solids: [sphere(radius, 0)] }]);
  const moving = drawChain("carrier", [{
    length: arm || pad, solids: [sphere(pad, arm)],
    ...(!arm && { motion: { type: "axes", axes: [{
      id: "slide", motion: "slide", direction: { x: 0, y: 0, z: 1 }, range: null, rest: 0,
    }] } }),
  }]);
  const { staging, schedule, motion } = playStated({
    end: 2 * MIDDLE, clearance: { margin }, tolerance: { distance: 1e-6, time: 1e-5 }, statements: [],
    bodies: [
      { id: "post", rig: post, fixed: true, place: [x, y, 0] },
      {
        id: "carrier", rig: moving, fixed: true, place: [x, 0, 0],
        values: { [arm ? "joint-1.turn" : "joint-1.slide"]: [-rate * MIDDLE, rate] },
      },
    ],
  });
  const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
  const pieces = viewPieces(staging, motion);
  const measure = (end: number, start: number = 0) => acceptStaged(measureClearances({
    staging, schedule, pieces, prepared, moving: [{ body: 1, interval: { start, end } }], later: [], last: null,
  })).map(({ clearance }) => clearance);
  const distance = (second: number) => {
    const travel = rate * (second - MIDDLE);
    const angle = travel * Math.PI / 180;
    return (arm ? AutoMovieGeometryMath.hypot(y - arm * AutoMovieGeometryMath.cos(angle), arm * AutoMovieGeometryMath.sin(angle)) : AutoMovieGeometryMath.hypot(y, travel)) - sum;
  };
  // First intersection with the required distance, by the cosine rule or Pythagoras.
  const onset = short <= 0 ? null : MIDDLE - (arm
    ? AutoMovieGeometryMath.acos((arm * arm + y * y - contact * contact) / (2 * arm * y)) * 180 / Math.PI
    : Math.sqrt(contact * contact - y * y)) / Math.abs(rate);
  return { measure, distance, onset, input: { staging, schedule, prepared, pieces } };
}

test.each([8, 16])("a swinging pad asks for exact proof only once across %i retained searches", (count) => {
  for (const short of [-1, 0, 0.002]) {
    const { input, distance } = pass(0.0398, 0, short, 0.1, 1, 0);
    const base = prepareMovementGround(input);
    base.open(input.pieces);
    let proofs = 0;
    const ground: ReturnType<typeof prepareMovementGround> = {
      ...base, pairs: {
        ...base.pairs, shapes: {
          ...base.pairs.shapes,
          proveOver: (bodies) => {
            const prove = base.pairs.shapes.proveOver(bodies);
            return (request) => {
              ++proofs;
              return prove(request);
            };
          },
        },
      },
    };
    const moving = [{ body: 1, interval: { start: 0, end: 2 * MIDDLE } }];
    const props = { ...input, ground, moving, later: [], last: null };
    const measured = acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure(props));
    const expected = short < 0 ? 0 : 1;
    assert.equal(proofs, expected);
    assert.equal(measured.length, 1);
    const { answer, least, worst } = measured[0]!.clearance;
    assert.equal(answer, short > 0 ? "below" : "clear");
    assert.ok(least !== null && least <= distance(MIDDLE) + 1e-6);
    if (short >= 0) assert.ok(Math.abs(least - distance(MIDDLE)) <= 1e-6);
    if (short > 0) assert.ok(worst !== null && Math.abs(least - distance(worst)) <= 1e-6);
    const lastSearch = { ...props, measured };
    for (let i = 0; i < count; ++i)
      assert.deepEqual(acceptStaged(AutoMovieKinematicsClearanceMeasuring.measure({ ...props, lastSearch })), measured);
    assert.equal(proofs, expected);
  }
});

// The mount figures are shortfalls against 10 cm, not penetration depths.
// These isolate the moving pair. They do not reproduce a whole rider or hand.
test.each([
  { name: "mount", radius: 0.25, margin: 0.1, short: 0.28686597139622316, arm: 0 },
  { name: "dismount", radius: 0.25, margin: 0.1, short: 0.32786866556849836, arm: 0 },
  { name: "seat", radius: 0.08, margin: 0, short: 0.00371548, arm: 0 },
  { name: "attend", radius: 0.05, margin: 0, short: 0.005199175437727049, arm: 0 },
  { name: "point", radius: 0.05, margin: 0, short: 0.012331586256611078, arm: 0 },
  { name: "size", radius: 0.05, margin: 0, short: 0.000741532234973679, arm: 0 },
  { name: "give", radius: 0.05, margin: 0, short: 0.002537433877379789, arm: 0 },
  { name: "small ball", radius: 0.0368, margin: 0, short: 0.002, arm: 0.1 },
  { name: "large ball", radius: 0.0398, margin: 0, short: 0.002, arm: 0.1 },
])("a moving pad crosses the $name clearance between two clear ends", ({ radius, margin, short, arm }) => {
  for (const sign of [-1, 1]) for (const offset of [0, sign * 1099511627776]) {
    const { measure, distance, onset } = pass(radius, margin, short, arm, sign, offset);
    assert.ok(onset !== null && onset > 0.001);
    assert.ok(distance(0) > margin && distance(2 * MIDDLE) > margin);
    assert.ok(Math.abs(distance(onset) - margin) < 1e-12);
    const initial = measure(2 * MIDDLE, MIDDLE);
    assert.deepEqual(initial.map(({ answer }) => answer), ["below"], JSON.stringify(initial));
    assert.equal(initial[0]!.worst, MIDDLE);
    assert.ok(Math.abs(initial[0]!.least! - distance(MIDDLE)) <= 1e-6);
    const before = measure(onset - 0.001);
    assert.deepEqual(before.map(({ answer }) => answer), ["clear"], JSON.stringify(before));
    for (const end of [onset + 0.001, 2 * MIDDLE]) {
      const found = measure(end);
      assert.deepEqual(found.map(({ answer }) => answer), ["below"], JSON.stringify(found));
      const { a, b, gap, least, worst } = found[0]!;
      assert.deepEqual([a.body, b.body].sort(), [0, 1]);
      assert.equal(gap, margin);
      assert.ok(worst !== null && worst >= onset && worst <= end);
      assert.ok(least !== null && least < margin);
      assert.ok(Math.abs(least - distance(worst)) <= 1e-6, JSON.stringify(found));
      if (end === 2 * MIDDLE) assert.ok(Math.abs(margin - least - short) <= 1e-6, JSON.stringify(found));
    }
  }
});

test("a grazing pad and a pad one millimetre farther out never cross the surface", () => {
  for (const arm of [0, 0.1]) for (const short of [0, -0.001]) {
    const { measure, distance } = pass(0.0398, 0, short, arm, 1, 0);
    assert.ok(Math.abs(distance(MIDDLE) + short) < 1e-12);
    const found = measure(2 * MIDDLE);
    assert.equal(found.length, 1);
    for (const { answer, least } of found) {
      assert.equal(answer, "clear", JSON.stringify(found));
      assert.ok(least !== null && least >= 0 && least <= -short + 1e-6);
    }
  }
});
