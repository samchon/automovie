import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { onBody } from "../test/trial/onBody";
import { offsetFrom } from "../test/trial/offsetFrom";
import { turnBy } from "../test/trial/turnBy";
import { wishFrame } from "../test/wishFrame";
import { beginPose } from "./beginPose";
import { heldShift } from "./heldShift";
import { holdPose } from "./holdPose";
import { holdVelocity } from "./holdVelocity";
import { keepsPins } from "./keepsPins";
import { rateRows } from "./rateRows";
import { readState } from "./readState";
import { searchPose } from "./searchPose";
import { stateProblem } from "./stateProblem";
import { tryDirect } from "./tryDirect";

const half = { x: 0.1, y: 0.1, z: 0.1 };

function station(offset: number) {
  return createBlockRig({ id: "moving", mass: 2, half, sites: [{
    id: "corner", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -offset, z: 0 } },
  }] });
}

function linear(distance: number, offset: number, stated: boolean, measure: boolean) {
  const request = stateBodies({
    bodies: [{ rig: station(offset) }],
    statements: [measure ? {
      type: "goal", id: "reach", when: { type: "moment", at: atMoment("start") },
      aim: {
        type: "measure", measure: { type: "distance", from: TRIAL_WORLD, to: onBody("moving"), along: { x: 0, y: 0, z: 1 } },
        within: { least: distance, most: distance },
      },
    } : wishFrame({ id: "reach", of: onBody("moving"), hold: { z: distance } })],
  });
  return stateProblem(askPose(request, {
    rounds: 20, habits: stated ? new Int32Array() : Int32Array.of(0, 1, 2, 3, 4, 5),
  }));
}

describe("A projected translation and the local trust region", (): void => {
  test.each([0, 1e-6, -1e-6])("position pins reverse a baseline with offset %s radians", (offset) => {
    const sites = [
      { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0.3, z: 0 }, { x: 0, y: 0, z: 0.25 },
    ].map((position, i) => ({ id: "point" + i, frame: { ...TRIAL_ORIGIN, position } }));
    const rig = createBlockRig({ id: "moving", half, mass: 1, sites });
    const c = Math.cos(offset);
    const s = Math.sin(offset);
    const given = stateBodies({
      bodies: [{ rig }],
      statements: sites.map(({ id, frame: { position: { x, y, z } } }) =>
        wishFrame({ id: "pin-" + id, of: onBody("moving", id), hold: {
          x: -c * x + s * y, y: -s * x - c * y, z,
        } })),
    });
    const result = AutoMovieKinematicsPoseSolve.solve(askPose(given, { rounds: 1 }));
    assert.ok(result.success);
    assert.equal(result.value.rounds, 0);
    assert.equal(result.value.answers.length, 3 * sites.length);
    assert.ok(result.value.answers.every(({ outcome }) => outcome.type === "met"));
    const { rotation } = result.value.pose.bodies[0]!.root;
    assert.ok(Math.abs(Math.abs(rotation.z) - Math.cos(offset / 2)) < 1e-12);
    assert.ok(Math.abs(rotation.w * Math.sign(rotation.z) + Math.sin(offset / 2)) < 1e-12);
  });

  test.each([8, 16])("%i position pins determine a proper root turn in one placement", (count) => {
    const sites = Array.from({ length: count }, (_, i) => ({
      id: "point" + i,
      frame: { ...TRIAL_ORIGIN, position: { x: (i % 2) / 10, y: ((i >> 1) % 2) / 10, z: i / (10 * count) } },
    }));
    const rig = createBlockRig({ id: "moving", half, mass: 1, sites });
    for (const reflect of [false, true]) {
      const given = stateBodies({
        bodies: [{ rig }],
        statements: sites.map(({ id, frame: { position: { x, y, z } } }) =>
          wishFrame({ id: "pin-" + id, of: onBody("moving", id), hold: {
            x: 1 - y, y: 2 + x, z: 3 + (reflect ? -z : z),
          } })),
      });
      const result = AutoMovieKinematicsPoseSolve.solve(askPose(given, { rounds: 1 }));
      assert.ok(result.success);
      if (reflect) {
        assert.ok(result.value.answers.some(({ outcome }) => outcome.type !== "met"));
        continue;
      }
      assert.equal(result.value.rounds, 0);
      assert.equal(result.value.answers.length, 3 * count);
      assert.ok(result.value.answers.every(({ outcome }) => outcome.type === "met"));
      const { position, rotation } = result.value.pose.bodies[0]!.root;
      assert.ok(Math.abs(position.x - 1) + Math.abs(position.y - 2) + Math.abs(position.z - 3) < 1e-12);
      assert.ok(Math.abs(rotation.z - Math.SQRT1_2) < 1e-12);
      assert.ok(Math.abs(rotation.w - Math.SQRT1_2) < 1e-12);
    }
  });

  test.each([8, 16])("%i projected hinge targets take the admissible root even across a forbidden arc", (count) => {
    const tip = onBody("lever", "tip");
    for (let i = 0; i < count; ++i) {
      const sign = i % 2 === 0 ? 1 : -1;
      const tangent = i % 4 >= 2;
      const degrees = tangent ? 90 : 150;
      const range = { least: -360 * count, most: 360 * count };
      const given = stateBodies({
        bodies: [{ rig: drawChain("lever", [{ length: 1, freedom: { range } }]), fixed: true }],
        statements: [
          wishFrame({ id: "across", of: tip, hold: { z: sign * (tangent ? 1 : 0.5) } }),
          wishFrame({ id: "behind", of: tip, hold: { y: { type: "bounded", most: tangent ? 0.1 : -0.25 } } }),
        ],
      });
      const result = AutoMovieKinematicsPoseSolve.solve(askPose(given, { rounds: 1 }));
      assert.ok(result.success);
      assert.equal(result.value.rounds, 0);
      assert.ok(result.value.answers.every(({ outcome }) => outcome.type === "met"));
      assert.ok(Math.abs(result.value.pose.bodies[0]!.values[0]! - sign * degrees) < 1e-9);
    }
  });

  test("a distance sphere and a stop admit only the negative hinge branch", () => {
    const given = stateBodies({
      bodies: [
        { rig: drawChain("lever", [{ length: 1, freedom: { range: { least: -170, most: 20 } } }]), fixed: true },
        { rig: createBlockRig({ id: "point", half, mass: null, sites: [] }), fixed: true,
          place: { ...TRIAL_ORIGIN, position: { x: 0, y: 1, z: 0 } } },
      ],
      statements: [{
        type: "goal", id: "distance", when: { type: "moment", at: atMoment("start") },
        aim: {
          type: "measure", measure: { type: "distance", from: onBody("point"), to: onBody("lever", "tip") },
          within: { least: 1, most: 1 },
        },
      }],
    });
    const solved = AutoMovieKinematicsPoseSolve.solve(askPose(given, { rounds: 1 }));
    assert.ok(solved.success);
    assert.equal(solved.value.rounds, 0);
    assert.ok(Math.abs(solved.value.pose.bodies[0]!.values[0]! + 60) < 1e-9);
  });

  test.each([-125, 125])("an orientation alone pivots by %d degrees without moving a free root", (degrees) => {
    const position = { x: 0.3, y: -0.4, z: 0.2 };
    const given = stateBodies({
      bodies: [{ rig: station(0.1), place: { ...TRIAL_ORIGIN, position } }],
      statements: [wishFrame({
        id: "turn", of: onBody("moving", "corner"), hold: { turnX: 0, turnY: 0, turnZ: degrees },
      })],
    });
    const result = AutoMovieKinematicsPoseSolve.solve(askPose(given, { rounds: 1 }));
    assert.ok(result.success);
    assert.deepEqual(result.warnings ?? [], []);
    assert.equal(result.value.rounds, 0);
    assert.deepEqual(result.value.answers.map(({ outcome }) => outcome.type), ["met", "met", "met"]);
    const root = result.value.pose.bodies[0]!.root;
    assert.deepEqual(root.position, position);
    const wanted = turnBy("z", degrees);
    for (const name of ["x", "y", "z", "w"] as const)
      assert.ok(Math.abs(root.rotation[name] - wanted[name]) < 1e-12);
  });

  test.each([-125, 125])("an on-axis site fixes a hinge at %d degrees from either side of a hold", (degrees) => {
    for (const reverse of [false, true]) {
      const tip = onBody("pivot", "tip");
      const anchor = onBody("stand");
      const given = stateBodies({
        bodies: [
          { rig: drawChain("pivot", [{ length: 0.4, direction: { x: 0, y: 1, z: 0 } }]), fixed: true },
          { rig: createBlockRig({ id: "stand", half, mass: null, sites: [] }), fixed: true },
        ],
        statements: [wishFrame({
          id: "turn", around: reverse ? tip : anchor, of: reverse ? anchor : tip,
          hold: { turnX: 0, turnY: reverse ? -degrees : degrees, turnZ: 0 },
        })],
      });
      const result = AutoMovieKinematicsPoseSolve.solve(askPose(given, { rounds: 1 }));
      assert.ok(result.success);
      assert.deepEqual(result.warnings ?? [], []);
      assert.equal(result.value.rounds, 0);
      assert.deepEqual(result.value.answers.map(({ outcome }) => outcome.type), ["met", "met", "met"]);
      assert.ok(Math.abs(result.value.pose.bodies[0]!.values[0]! - degrees) < 1e-12);
    }
  });

  test("the orientation of a hinge cannot excuse a missed position on the same frame", () => {
    const given = stateBodies({
      bodies: [{ rig: drawChain("lever", [{ length: 0.4 }]), fixed: true }],
      statements: [wishFrame({
        id: "turn", of: onBody("lever", "tip"),
        hold: { x: 0.1, y: 0, z: 0.4, turnX: 90, turnY: 0, turnZ: 0 },
      })],
    });
    const result = AutoMovieKinematicsPoseSolve.solve(askPose(given, { rounds: 1 }));
    assert.ok(result.success);
    assert.ok(result.value.answers.some(({ outcome }) => outcome.type !== "met"));
  });

  test("an exact relative turn places an offset site in either direction without a search round", () => {
    for (const reverse of [false, true]) {
      const anchor = onBody("stand");
      const corner = onBody("moving", "corner");
      const held = (value: number) => ({ type: "held" as const, value });
      const given = stateBodies({
        bodies: [
          { rig: station(0.1) },
          { rig: createBlockRig({ id: "stand", half, mass: null, sites: [] }),
            fixed: true, place: { rotation: turnBy("z", 90), position: { x: 1, y: 0, z: 0 } } },
        ],
        statements: [{
          type: "relation", id: "offset", meet: "frames",
          a: reverse ? corner : anchor, b: reverse ? anchor : corner,
          during: { type: "interval", from: atMoment("start"), to: null },
          hold: { x: held(0.2), y: held(0), z: held(0), turnX: held(90), turnY: held(0), turnZ: held(0) },
        }],
      });
      const result = AutoMovieKinematicsPoseSolve.solve(askPose(given, { rounds: 1 }));
      assert.ok(result.success);
      assert.equal(result.value.rounds, 0);
      assert.deepEqual(result.warnings ?? [], []);
      assert.deepEqual(result.value.answers.map(({ outcome }) => outcome.type), Array(6).fill("met"));
      const { position, rotation } = result.value.pose.bodies[0]!.root;
      // The stand's X points up. The corner is 0.1 m along local -Y,
      // which the two opposite quarter turns take to opposite Z axes.
      const sign = reverse ? -1 : 1;
      assert.ok(Math.abs(position.x - 1) < 1e-12);
      assert.ok(Math.abs(position.y - sign * 0.2) < 1e-12);
      assert.ok(Math.abs(position.z - sign * 0.1) < 1e-12);
      assert.ok(Math.abs(rotation.w - 0.5) < 1e-12);
      assert.ok(Math.abs(rotation.x - sign * 0.5) < 1e-12);
      assert.ok(Math.abs(rotation.y - sign * 0.5) < 1e-12);
      assert.ok(Math.abs(rotation.z - 0.5) < 1e-12);
    }
  });

  test("a kept frame restores a free root from its earlier offset site, including its nonzero turn", () => {
    const kept = { type: "kept", at: atMoment("start") } as const;
    const given = stateBodies({
      bodies: [{ rig: station(0.1) }],
      statements: [wishFrame({
        id: "return", of: onBody("moving", "corner"),
        when: { type: "moment", at: atMoment("last") },
        hold: { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept },
      })],
    });
    const moment = given.staging.moments.findIndex(({ statement }) => statement?.path.at(-1) === "start");
    assert.ok(moment >= 0);
    for (const x of [0.4, -0.2, 0.4]) {
      const earlier = { position: { x, y: 0.8, z: -0.3 }, rotation: turnBy("x", 90) };
      const pose = { bodies: [{ ...given.pose.bodies[0]!, root: earlier }] };
      const result = AutoMovieKinematicsPoseSolve.solve(askPose(given, {
        second: 1, side: "left", rounds: 1, kept: [{ moment, pose }],
      }));
      assert.ok(result.success);
      assert.equal(result.value.rounds, 0);
      assert.deepEqual(result.warnings ?? [], []);
      assert.deepEqual(result.value.answers.map(({ outcome }) => outcome.type), Array(6).fill("met"));
      const { position, rotation } = result.value.pose.bodies[0]!.root;
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(position[axis] - earlier.position[axis]) < 1e-12);
      for (const axis of ["x", "y", "z", "w"] as const)
        assert.ok(Math.abs(rotation[axis] - earlier.rotation[axis]) < 1e-12);
    }
  });

  test("a stationary local reference determines one free hinge and leaves the other coordinate fixed", () => {
    for (const length of [0.25, 1]) {
      const given = stateBodies({
        bodies: [
          { rig: drawChain("lever", [{ length }, { length }]), fixed: true },
          { rig: createBlockRig({ id: "table", half, mass: null, sites: [] }), fixed: true,
            place: { rotation: turnBy("x", 90), position: { x: 0, y: length, z: 0 } } },
        ],
        statements: [wishFrame({ id: "lock", around: onBody("table"), of: onBody("lever", "tip"),
          hold: { x: 0, y: length, z: 0 } })],
      });
      const props = askPose({ ...given, unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(1) }] });
      const result = AutoMovieKinematicsPoseSolve.solve({ ...props, rounds: 1 });
      assert.ok(result.success);
      assert.deepEqual(result.warnings ?? [], []);
      assert.equal(result.value.rounds, 0);
      assert.deepEqual(result.value.answers.map(({ outcome }) => outcome.type), ["met", "met", "met"]);
      const values = result.value.pose.bodies[0]!.values;
      assert.equal(values[0], 0);
      assert.ok(Math.abs(values[1]! - 90) < 1e-12);
      const coupled = AutoMovieKinematicsPoseSolve.solve(askPose(given));
      assert.ok(coupled.success && coupled.value.rounds > 0);
      assert.ok(coupled.value.answers.every(({ outcome }) => outcome.type === "met"));
    }
  });

  test("a half turn brings an offset site to its pin from either side of the hold", () => {
    for (const reverse of [false, true]) {
      const pin = onBody("base");
      const site = onBody("moving", "corner");
      const given = stateBodies({
        bodies: [
          { rig: station(0.1) },
          { rig: createBlockRig({ id: "base", half, mass: null, sites: [] }),
            fixed: true, place: { rotation: turnBy("x", 180), position: { x: 0, y: 0.5, z: 0 } } },
        ],
        statements: [{
          type: "relation", id: "pin", meet: "frames",
          a: reverse ? site : pin, b: reverse ? pin : site,
          during: { type: "interval", from: atMoment("start"), to: null }, hold: {},
        }],
      });
      const found = AutoMovieKinematicsPoseSolve.solve(askPose(given, { rounds: 1 }));
      assert.ok(found.success);
      assert.deepEqual(found.warnings ?? [], []);
      assert.ok(found.value.answers.length && found.value.answers.every(({ outcome }) => outcome.type === "met"));
      const { position, rotation } = found.value.pose.bodies[0]!.root;
      assert.ok(Math.abs(position.y - 0.4) < 1e-12);
      assert.ok(Math.abs(rotation.w) < 1e-12);
    }
  });

  test("a pin closes the full displacement on turned axes without spending another round", () => {
    const rotation = turnBy("z", 90);
    const given = stateBodies({
      bodies: [
        { rig: station(0.1), place: { rotation, position: { x: 0.0008, y: -0.0008, z: 0 } } },
        { rig: createBlockRig({ id: "base", half, mass: null, sites: [] }),
          fixed: true, place: { ...TRIAL_ORIGIN, rotation } },
      ],
      statements: [{
        type: "relation", id: "pin", a: onBody("base"), b: onBody("moving"), meet: "frames",
        during: { type: "interval", from: atMoment("start"), to: null }, hold: {},
      }],
    });
    const props = askPose(given, { rounds: 1 });
    const problem = stateProblem(props);
    const at = readState(problem, beginPose(problem));
    assert.ok(at.misses.every(({ most }) => most <= 1));
    const shift = heldShift(problem, at);
    assert.ok(shift && Math.abs(shift[0]! + 0.0008) < 1e-12 && Math.abs(shift[1]! - 0.0008) < 1e-12);
    const flat = new Float64Array(6);
    assert.equal(heldShift({ ...problem, props: { ...props, rates: { least: flat, most: flat } } }, at), null);
    const untouched = searchPose(stateProblem({ ...props, rounds: 0 }));
    assert.deepEqual(untouched.state.pose, at.pose);
    const found = AutoMovieKinematicsPoseSolve.solve(props);
    assert.ok(found.success && found.value.rounds <= 1);
    const { x, y, z } = found.value.pose.bodies[0]!.root.position;
    assert.ok(AutoMovieGeometryMath.hypot(x, y, z) <= given.staging.staging.tolerance.distance);
    assert.ok(found.value.answers.length >= 3 && found.value.answers.every(({ outcome }) => outcome.type === "met"));
  });

  test("a pin correction cannot trade a held turn for a smaller translation", () => {
    for (const axis of ["x", "y", "z"] as const) {
      const given = stateBodies({
        bodies: [{ rig: station(0.1) }],
        statements: [{
          type: "relation", id: "pin", a: TRIAL_WORLD, b: onBody("moving"), meet: "frames",
          during: { type: "interval", from: atMoment("start"), to: null }, hold: {},
        }],
      });
      const problem = stateProblem(askPose(given));
      const at = (x: number, angle: number) => readState(problem, { bodies: [{
        ...given.pose.bodies[0]!, root: { position: { x, y: 0, z: 0 }, rotation: turnBy(axis, angle) },
      }] });
      const { distance, angle } = given.staging.staging.tolerance;
      const before = at(3 * distance, 0);
      const closer = at(0, 2 * angle);
      assert.equal(keepsPins(before, closer), false);
      assert.equal(keepsPins(closer, before), false);
      assert.equal(keepsPins(before, at(0.9 * distance, 0.9 * angle)), true);
    }
  });

  test("two pins share their translation and velocity without moving an already held pin outside", () => {
    const paired = (a: number, b: number) => {
      const given = stateBodies({
        bodies: [
          { rig: station(0.1) },
          { rig: createBlockRig({ id: "base", half, mass: null, sites: [] }), fixed: true },
        ],
        statements: [a, b].map((x, i) => ({
          type: "relation" as const, id: `pin${i}`, meet: "frames" as const,
          a: offsetFrom(onBody("base"), { x, y: i === 0 ? 0 : -0.1, z: 0 }),
          b: onBody("moving", i === 0 ? undefined : "corner"),
          during: { type: "interval" as const, from: atMoment("start"), to: null }, hold: {},
        })),
      });
      const zero = TRIAL_ORIGIN.position;
      const problem = stateProblem(askPose(given, {
        near: { bodies: given.pose.bodies.map((one) => ({
          ...one, velocity: { linear: zero, angular: zero }, rates: new Float64Array(),
        })) },
      }));
      return { problem, state: readState(problem, beginPose(problem)) };
    };
    const close = paired(0.0016, 0.0016);
    const step = heldShift(close.problem, close.state);
    assert.ok(step && Math.abs(step[0]! - 0.0016) <= 1e-12);
    const conflict = paired(0.0016, -0.0008);
    assert.equal(heldShift(conflict.problem, conflict.state), null);
    const { problem, state } = paired(0, 0);
    const rates = Float64Array.of(0.00002, 0, 0, 0, 0, 0);
    let reads = 0;
    const constraints = () => {
      ++reads;
      return rateRows(problem, state, holdPose(problem, state), []);
    };
    const still = holdVelocity(problem, state, rates, 1e-9, constraints);
    assert.ok(still.every((value) => Math.abs(value) <= 1e-9));
    assert.equal(holdVelocity(problem, state, still, 1e-9, constraints), still);
    assert.equal(reads, 1);
    const locked = () => constraints().map((rank, i) => i === 0
      ? rank.map((row, j) => j === 0 ? { ...row, least: 0, most: 0 } : row) : rank);
    assert.equal(holdVelocity(problem, state, rates, 1e-9, locked), rates);
    assert.equal(reads, 2);
    // The lower pin sees a velocity from spin even when the origin is
    // still. The angular equality must be solved along with both pins.
    const spinning = Float64Array.of(0, 0, 0, 0, 0, 0.0002);
    const fixed = holdVelocity(problem, state, spinning, 1e-9, constraints);
    assert.ok(fixed.every((value) => Math.abs(value) <= 1e-9));
    assert.equal(reads, 3);
    // A unilateral coordinate bound allows inward motion (x >= 0) and
    // freezes only when the projected rate would leave the bound.
    const inward = () => constraints().map((rank, i) => i === 0
      ? rank.map((row, j) => j === 0 ? { ...row, least: -Infinity, most: 0 } : row) : rank);
    const allowed = holdVelocity(problem, state, Float64Array.of(-0.00002, 0, 0, 0, 0, 0), 1e-9, inward);
    assert.ok(allowed.every((value) => Math.abs(value) <= 1e-9));
    const outward = () => constraints().map((rank, i) => i === 0
      ? rank.map((row, j) => j === 0 ? { ...row, least: 0, most: Infinity } : row) : rank);
    const blocked = holdVelocity(problem, state, Float64Array.of(0.00002, 0, 0, 0, 0, 0), 1e-9, outward);
    assert.ok(blocked.every((value) => Math.abs(value) <= 1e-9));
    // A unilateral non-pin row in the same or earlier rank must not be
    // frozen when moving further inside its feasible half-space.
    const slack = () => constraints().map((rank, i) => i === 0
      ? [...rank, {
          change: Float64Array.of(1, 0, 0, 0, 0, 0), least: -Infinity, most: 0.001,
          weight: 1, sharpness: 0, statement: -1, speed: null, behind: [null, null] as const,
        }]
      : rank);
    const slipped = holdVelocity(problem, state, rates, 1e-9, slack);
    assert.ok(slipped.every((value) => Math.abs(value) <= 1e-9));
  });

  test("a rounding residue on a bounded axis does not keep the pins from stopping the others", () => {
    const given = stateBodies({
      bodies: [
        { rig: station(0.1) },
        { rig: createBlockRig({ id: "base", half, mass: null, sites: [] }), fixed: true },
      ],
      statements: [0, -0.1].map((y, i) => ({
        type: "relation" as const, id: `pin${i}`, meet: "frames" as const,
        a: offsetFrom(onBody("base"), { x: 0, y, z: 0 }), b: onBody("moving", i === 0 ? undefined : "corner"),
        during: { type: "interval" as const, from: atMoment("start"), to: null }, hold: {},
      })),
    });
    const zero = TRIAL_ORIGIN.position;
    const problem = stateProblem(askPose(given, {
      near: { bodies: given.pose.bodies.map((one) => ({
        ...one, velocity: { linear: zero, angular: zero }, rates: new Float64Array(),
      })) },
    }));
    const state = readState(problem, beginPose(problem));
    const asked = rateRows(problem, state, holdPose(problem, state), []);
    const still = 1e-9;
    const hold = (rates: Float64Array, least: number, most: number): Float64Array =>
      holdVelocity(problem, state, rates, still, () => asked.map((rank, i) => i === 0
        ? rank.map((row, j) => j === 0 ? { ...row, least, most } : row) : rank));
    for (const residue of [-1e-16, 1e-16])
      for (const [least, most] of [[0, 0], [0, Infinity], [-Infinity, 0]] as const) {
        const held = hold(Float64Array.of(residue, 0.00002, 0, 0, 0, 0.0002), least, most);
        assert.ok(held.every((value) => Math.abs(value) <= still), JSON.stringify({ residue, least, most, held: [...held] }));
      }
    // An axis that really moves against its lock leaves no answer.
    const moving = Float64Array.of(2 * still, 0.00002, 0, 0, 0, 0);
    assert.equal(hold(moving, 0, 0), moving);
  });

  test("an unmovable yaw miss in the same rank does not hide a solvable slide or blow up its rate", () => {
    for (const [most, expectedQ, expectedRate] of [[1, 0.7204, -0.472], [0.7, 0.7, 0]] as const) {
      const slider = drawChain("drive", [{
        length: 0.25,
        motion: { type: "axes", axes: [{
          id: "reach", motion: "slide", direction: { x: 0, y: -1, z: 0 },
          range: { least: 0.1, most }, rest: Math.min(most, 0.7168), speed: 5, acceleration: 100,
        }] },
      }]);
      const given = stateBodies({
        bodies: [
          { rig: slider, fixed: true, place: { position: { x: 0, y: 0.4704, z: 0 }, rotation: { x: -4.4e-32, y: 4.5e-16, z: -5.8e-32, w: -1 } } },
          { rig: createBlockRig({ id: "ground", half, mass: null, sites: [] }), fixed: true },
        ],
        statements: [{
          type: "relation", id: "pad", a: onBody("ground"), b: onBody("drive", "tip"), meet: "frames",
          during: { type: "interval", from: atMoment("start"), to: null }, hold: {},
        }],
        tolerance: { distance: 0.001 },
      });
      const zero = TRIAL_ORIGIN.position;
      const near = {
        bodies: given.pose.bodies.map((one, index) => ({
          ...one,
          velocity: { linear: { x: 0, y: index === 0 ? -0.472 : 0, z: 0 }, angular: zero },
          rates: new Float64Array(one.values.length),
        })),
      };
      const solved = AutoMovieKinematicsPoseSolve.solve(askPose(given, { near, rounds: 20 }));
      assert.ok(solved.success);
      const body = solved.value.pose.bodies[0]!;
      // Tip stands at y = 0.4704 + 0.25 - q = 0 => q = 0.7204, rate = vy = -0.472.
      // When clamped at 0.7, the orthogonal roundoff rows must not blow up the rate.
      assert.ok(Math.abs(body.values[0]! - expectedQ) <= 0.001, `most=${most} q=${body.values[0]}`);
      assert.ok(Math.abs(body.rates![0]! - expectedRate) <= 1e-6, `most=${most} rate=${body.rates![0]}`);
    }
  });

  test("opposing pins can fold a hinge inward from a stop without displacing the base", () => {
    for (const sign of [-1, 1]) {
      const rig = drawChain("lever", [{
        length: 1, freedom: { range: sign > 0 ? { least: 0, most: 90 } : { least: -90, most: 0 } },
      }]);
      const given = stateBodies({
        bodies: [{ rig }, { rig: createBlockRig({ id: "base", half, mass: null, sites: [] }), fixed: true }],
        statements: [0, 1].map((y) => ({
          type: "relation" as const, id: "pin" + y, meet: "frames" as const,
          a: offsetFrom(onBody("base"), { x: 0, y, z: y * sign * 0.004 }),
          b: onBody("lever", y ? "tip" : undefined),
          during: { type: "interval" as const, from: atMoment("start"), to: null },
          hold: y ? { turnX: { type: "open" as const } } : {},
        })),
        tolerance: { distance: 0.001 },
      });
      const problem = stateProblem(askPose(given));
      const state = readState(problem, beginPose(problem));
      const step = heldShift(problem, state);
      assert.ok(step && sign * step[6]! > 0);
      assert.ok(Math.abs(step[2]!) <= given.staging.staging.tolerance.distance);
    }
  });

  test("a hinge a rounding away from its stop holds up the others no more than one at it", () => {
    const lever = (sign: number) => {
      const given = stateBodies({
        bodies: [
          { rig: drawChain("lever", [{
            length: 1, freedom: { range: sign > 0 ? { least: 0, most: 90 } : { least: -90, most: 0 } },
          }]) },
          { rig: createBlockRig({ id: "base", half, mass: null, sites: [] }), fixed: true },
        ],
        statements: [0, 1].map((y) => ({
          type: "relation" as const, id: "pin" + y, meet: "frames" as const,
          a: offsetFrom(onBody("base"), { x: 0, y, z: -y * sign * 0.004 }),
          b: onBody("lever", y ? "tip" : undefined),
          during: { type: "interval" as const, from: atMoment("start"), to: null },
          hold: y ? { turnX: { type: "open" as const } } : {},
        })),
        tolerance: { distance: 0.001 },
      });
      const problem = stateProblem(askPose(given));
      return { problem, state: readState(problem, beginPose(problem)) };
    };
    for (const sign of [-1, 1]) {
      const { problem, state } = lever(sign);
      const shift = (room: number): Float64Array => {
        const { box } = state;
        const least = box.least.map((value, i) => i === 6 && sign > 0 ? -room : value);
        const most = box.most.map((value, i) => i === 6 && sign < 0 ? room : value);
        const step = heldShift(problem, { ...state, box: { ...box, least, most } });
        assert.ok(step);
        return step;
      };
      const stopped = shift(0);
      assert.equal(stopped[6], 0);
      assert.ok(stopped.some((value) => Math.abs(value) > 1e-4), `${stopped}`);
      for (const room of [1e-20, 1e-15, 1e-9]) {
        const near = shift(room);
        assert.ok(-sign * near[6]! >= 0 && -sign * near[6]! <= room);
        // A sharp turn beside a plain shift makes the last digits of one step differ by about 1e-13.
        assert.ok(near.every((value, i) => Math.abs(value - stopped[i]!) <= 2 * room + 1e-12), `${room}: ${near} beside ${stopped}`);
      }
    }
  });

  test("a settled translation takes no trial and an untried miss remains undecided", () => {
    for (const count of [2, 4]) {
      let trials = 0;
      for (let index = 0; index < count; ++index) {
        const sign = index % 2 ? -1 : 1;
        const near = linear(sign * 1e-8, 0.1, true, false);
        const far = linear(sign * 0.04, 0.1, true, false);
        const run = (problem: typeof near, rounds: number) => {
          return searchPose({
            ...problem, props: { ...problem.props, rounds },
            freedoms: problem.freedoms.map((freedom) => ({
              ...freedom,
              get step() {
                ++trials;
                return freedom.step;
              },
            })),
          });
        };
        const before = trials;
        const held = run(near, 20);
        const untried = run(far, 0);
        assert.deepEqual([held.rounds, held.stopped, untried.rounds, untried.stopped], [0, "settled", 0, "rounds"]);
        assert.equal(trials, before);
        assert.ok(held.state.misses.every(({ most }) => most <= 1));
        assert.ok(untried.state.misses.some(({ most }) => most > 1));
        const report = AutoMovieKinematicsPoseSolve.solve({ ...far.props, rounds: 0 });
        assert.ok(report.success);
        assert.deepEqual(report.value.pose, untried.state.pose);
        assert.deepEqual(report.value.answers.map(({ outcome }) => [
          outcome.type, outcome.type === "undecided" && outcome.termination,
        ]), [["undecided", "exhausted"]]);
        const moved = run(far, 20);
        assert.ok(trials > before);
        assert.ok(moved.rounds > 0 && moved.rounds <= 20 && moved.stopped === "settled");
        assert.ok(Math.abs(moved.state.pose.bodies[0]!.root.position.z - sign * 0.04) <= 0.001);
        assert.deepEqual([...near.findings, ...far.findings, ...held.state.findings, ...moved.state.findings], []);
      }
    }
  });

  test("a linear measure and a frame reach the same endpoint without exhausting their step budget", (): void => {
    const samples = [];
    for (const stated of [true, false]) for (const measure of [true, false]) {
      for (const offset of [0.1, 1]) for (const distance of [-2, -0.04, 0.04, 2]) {
        const problem = linear(distance, offset, stated, measure);
        const expected = { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: distance } };
        const pose = beginPose(problem);
        const truth = readState(problem, { bodies: [{ ...pose.bodies[0]!, root: expected }] });

        // Every direct trial and every ranked step reads the first shift limit.
        // The search must do only the work of a single successful direct trial.
        let reads: number = 0;
        const [first, ...rest] = problem.freedoms;
        const counted = {
          ...problem,
          freedoms: [{
            ...first!,
            get step(): number {
              ++reads;
              return first!.step;
            },
          }, ...rest],
        };
        const direct = tryDirect(counted, readState(problem, pose), problem.props.rounds);
        const directReads: number = reads;
        reads = 0;
        const posed = searchPose(counted);
        const solved = posed.state.pose.bodies[0]!.root;
        samples.push({
          stated, measure, offset, distance, trust: problem.freedoms[2]!.step, before: truth.misses.map(({ most }) => most),
          directZ: direct.state?.pose.bodies[0]!.root.position.z, directRounds: direct.rounds, directReads, reads,
          rounds: posed.rounds, z: solved.position.z, after: posed.state.misses.map(({ most }) => most),
        });
        assert.deepEqual(solved.rotation, expected.rotation);
        assert.deepEqual([solved.position.x, solved.position.y], [0, 0]);
        assert.deepEqual([...problem.findings, ...truth.findings, ...(direct.state?.findings ?? []), ...posed.state.findings], []);
      }
    }
    assert.equal(samples.length, 32);
    assert.ok(samples.every(({ before, after, rounds, distance, z, directZ, directRounds, directReads, reads }) =>
      before.length > 1 && before.every((m) => m <= 1) && after.every((m) => m <= 1) &&
      Math.abs(z - distance) <= 0.001 && rounds <= 20 && directZ === z && directRounds === rounds &&
      directReads > 0 && reads === directReads),
    JSON.stringify(samples));
  });

  test("a bounded projection uses the axes of a turned fixed frame", (): void => {
    const request = stateBodies({
      bodies: [
        { rig: station(0.1) },
        { rig: createBlockRig({ id: "base", mass: null, half, sites: [] }), fixed: true,
          place: { position: { x: 1, y: 0, z: 0 }, rotation: turnBy("y", 90) } },
      ],
      statements: [{
        type: "goal", id: "range", when: { type: "moment", at: atMoment("start") },
        aim: {
          type: "measure",
          measure: { type: "distance", from: onBody("base"), to: onBody("moving"), along: { x: 0, y: 0, z: 1 } },
          within: { least: 2, most: 3 },
        },
      }],
    });
    const problem = stateProblem(askPose(request, { rounds: 20 }));
    const direct = tryDirect(problem, readState(problem, beginPose(problem)), 20);
    assert.ok(direct.state !== null);
    const { x, y, z } = direct.state.pose.bodies[0]!.root.position;
    assert.ok(Math.abs(x - 3) <= 0.001 && Math.abs(y) <= 0.001 && Math.abs(z) <= 0.001);
    assert.ok(direct.state.misses.every(({ most }) => most <= 1));
    assert.deepEqual([...problem.findings, ...direct.state.findings], []);
  });

  test("a zero angular derivative cannot certify a length or moving axes", (): void => {
    const along = { x: 0, y: 1, z: 0 };
    for (const frames of [
      { from: TRIAL_WORLD, to: onBody("moving") },
      { from: onBody("moving"), to: TRIAL_WORLD, along },
    ]) {
      const request = stateBodies({
        bodies: [{ rig: station(0.1) }],
        statements: [{
          type: "goal", id: "reach", when: { type: "moment", at: atMoment("start") },
          aim: { type: "measure", measure: { type: "distance", ...frames }, within: { least: 2, most: 2 } },
        }],
      });
      const problem = stateProblem(askPose(request, { rounds: 20 }));
      const start = readState(problem, beginPose(problem));
      const { change } = start.rows[1]![0]!;
      assert.ok(change.subarray(0, 3).some((value) => value !== 0));
      assert.ok(change.subarray(3).every((value) => value === 0));
      assert.deepEqual(tryDirect(problem, start, 20), { state: null, rounds: 1 });
    }
  });

  test("a distant root cannot pass a support edge or outrun its carrier", (): void => {
    const block = linear(2, 0.1, true, false);
    const supported = stateProblem({
      ...block.props,
      masses: [{
        bodies: Int32Array.of(0), centre: [null, null, null], velocity: null,
        edges: [{ normal: { x: 0, y: 0, z: 1 }, most: 0.25 }], rank: 1,
      }],
    });
    const request = stateBodies({
      bodies: [{ rig: FOUR_LEGGED_RIG }],
      statements: [wishFrame({ id: "move", of: onBody(FOUR_LEGGED_RIG.id), hold: { z: 20 } })],
    });
    const limited = stateProblem(askPose({
      ...request, unknowns: [{ body: 0, root: true, coordinates: new Int32Array() }],
    }, { rounds: 20, reach: { from: request.pose, over: 0.05 } }));
    for (const problem of [supported, limited]) {
      const start = readState(problem, beginPose(problem));
      assert.deepEqual([...problem.findings, ...start.findings], []);
      assert.deepEqual(tryDirect(problem, start, 20), { state: null, rounds: 1 });
    }
  });

  test("a translation with clearance still respects the opposing face", (): void => {
    for (const sign of [-1, 1]) {
      const request = stateBodies({
        bodies: [
          { rig: station(0.1) },
          { rig: createBlockRig({ id: "stop", mass: null, half, sites: [] }), fixed: true,
            place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: sign * 0.5 } } },
        ],
        statements: [
          wishFrame({ id: "move", of: onBody("moving"), hold: { z: sign * 2 }, rank: 1000 }),
          {
            type: "goal", id: "touch", when: { type: "moment", at: atMoment("start") }, rank: 10,
            aim: { type: "measure", measure: { type: "clearance", a: { bodies: ["moving"] }, b: { bodies: ["stop"] } },
              within: { least: 0, most: 0 } },
          },
        ],
      });
      const { bodies, first } = AutoMovieKinematicsClearanceMeasuring.prepare({
        rigs: request.staging.bodies.map(({ rig }) => rig),
      }).value;
      const problem = stateProblem(askPose(request, {
        rounds: 20, solids: { bodies, first, slack: 0.0025, pairs: [{
          pair: { type: "apart", a: first[0]!, b: first[1]!, gap: 0 }, statement: request.numbers.get("touch")!, rank: 10,
        }] },
      }));
      const result = searchPose(problem);
      const current = readState(problem, result.state.pose);
      const z = current.pose.bodies[0]!.root.position.z;
      assert.ok(Math.abs(z - sign * 0.3) <= 0.001, JSON.stringify({ z, sign, misses: current.misses }));
      assert.ok(current.misses[1]!.most <= 1 && current.misses[2]!.most > 1);
      assert.deepEqual([...problem.findings, ...current.findings], []);
      const solved = AutoMovieKinematicsPoseSolve.solve(problem.props);
      assert.ok(solved.success);
      assert.deepEqual(solved.warnings ?? [], []);
      assert.equal(solved.value.pose.bodies[0]!.root.position.z, z);
      const outcome = (id: string) => solved.value.answers.find(
        ({ statement }) => statement === request.numbers.get(id),
      )?.outcome.type;
      assert.equal(outcome("touch"), "met");
      assert.ok(solved.value.answers.some(({ statement, outcome }) =>
        statement === request.numbers.get("move") && outcome.type !== "met"));
    }
  });

  test("a site beside the origin comes as far as the origin does, and only a large turn is left to the ranks", (): void => {
    for (const distance of [-2, 2]) for (const turnX of [undefined, 30, 90]) {
      const request = stateBodies({
        bodies: [{ rig: station(0.1) }],
        statements: [wishFrame({ id: "tip", of: onBody("moving", "corner"), hold: { z: distance, ...(turnX === undefined ? {} : { turnX }) } })],
      });
      const problem = stateProblem(askPose(request, { rounds: 20 }));
      const started = readState(problem, beginPose(problem));
      const row = started.rows[1]![0]!;
      assert.ok(row.change[2] !== 0 && row.change[3] !== 0);
      const { state, rounds } = tryDirect(problem, started, 20);
      if (turnX === 90) {
        assert.deepEqual({ state, rounds }, { state: null, rounds: 1 });
        continue;
      }
      assert.ok(state !== null && rounds <= 5, `${distance} m and ${turnX} deg take ${rounds} rounds`);
      const { position: { z }, rotation: { w, x } } = state.pose.bodies[0]!.root;
      // The corner lies 0.1 m below the origin, so a turn about X lays it at -0.1 sin(turn) along Z.
      assert.ok(Math.abs(z - 0.1 * 2 * w * x - distance) <= 0.001);
      if (turnX !== undefined) assert.ok(Math.abs(Math.abs(x) - 0.258819) <= 1e-3);
    }
  });
});
