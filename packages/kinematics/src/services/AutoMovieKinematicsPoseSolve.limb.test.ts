import {
  AutoMovieGeometryQuaternion as Rotation,
  AutoMovieGeometryVector3 as Vector,
} from "@automovie/geometry";
import type {
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingGoal,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { askPose } from "../internal/test/askPose";
import { createWalker } from "../internal/test/limb/createWalker";
import { placePart } from "../internal/test/placePart";
import { playStated } from "../internal/test/playStated";
import { readStaged } from "../internal/test/readStaged";
import { stateBodies } from "../internal/test/stateBodies";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { TRIAL_WORLD } from "../internal/test/trial/TRIAL_WORLD";
import { atMoment } from "../internal/test/trial/atMoment";
import { goalOnPlace } from "../internal/test/trial/goalOnPlace";
import { offsetFrom } from "../internal/test/trial/offsetFrom";
import { onBody } from "../internal/test/trial/onBody";
import { turnBy } from "../internal/test/trial/turnBy";
import { AutoMovieKinematicsPoseSolve } from "./AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsStagingReporting } from "./AutoMovieKinematicsStagingReporting";

const root = { ...TRIAL_ORIGIN, position: { x: 2, y: 0, z: 0 } };
const ankle = { ...TRIAL_ORIGIN, position: { x: 1.9, y: 0.1, z: 0 } };

function reach(site: string, target: IAutoMovieRigidTransform, distance = 1e-12): IAutoMovieStagingGoal {
  return {
    type: "goal", id: "target", when: { type: "moment", at: atMoment("start") },
    aim: {
      type: "frame", frame: onBody("a", site), in: offsetFrom(TRIAL_WORLD, target.position, target.rotation),
      tolerance: { angle: 0.01, distance },
    },
  };
}

function request(rig: IAutoMovieRig, ...statements: IAutoMovieStagingGoal[]) {
  const stated = stateBodies({ bodies: [{ id: "a", rig, place: root, fixed: true }], statements });
  const props = askPose(stated, { habits: Int32Array.from(stated.pose.bodies[0]!.values.keys()) });
  const solve = () => acceptStaged(AutoMovieKinematicsPoseSolve.solve(props));
  const frame = (result: AutoMovieKinematicsPoseSolve.ISolved, site: string) =>
    placePart(stated.staging, result.pose, "a", site);
  return { solve, frame, stated };
}

function meets(result: AutoMovieKinematicsPoseSolve.ISolved): boolean {
  return result.answers.length > 0 && result.answers.every(({ outcome }) => outcome.type === "met");
}

function match(target: IAutoMovieRigidTransform, actual: IAutoMovieRigidTransform): void {
  const gap = Vector.distance(actual.position, target.position);
  const turn = Rotation.angle(actual.rotation, target.rotation) * 180 / Math.PI;
  assert.ok(gap < 1e-12 && turn <= 0.01, JSON.stringify({ gap, turn, target, actual }));
}

describe("Limb goals and their independent limits", (): void => {
  test("a lateral pole leaves a straight supporting leg in the entered pose", (): void => {
    const { solve, frame, stated } = request(createWalker({ side: { x: -1, y: 0, z: 0 } }), reach("ankle", ankle));
    const result = solve();
    assert.ok(meets(result), JSON.stringify(result.answers));
    match(ankle, frame(result, "ankle"));
    assert.deepEqual(result.pose, stated.pose);
    assert.deepEqual(result.limits, []);
  });

  test("a bent elbow can meet a wrist target away from the preferred pole and a fresh solve stays independent", (): void => {
    // Forward kinematics of the two 0.3 m bars. The twist after flexion
    // changes the attitude of the hand but leaves its position unchanged.
    const target = {
      position: { x: 1.7, y: 0.9, z: 0.3 },
      rotation: Rotation.multiply(turnBy("y", 90), turnBy("x", 35)),
    };
    const actor = () => createWalker({ pole: { x: 1, y: 0, z: 0 } });
    const { solve, frame, stated } = request(actor(), reach("wrist", target));
    const first = solve();
    const before = frame(first, "wrist");
    const cold = request(actor(), reach("wrist", target)).solve();
    first.pose.bodies[0]!.values[0] = -1;
    assert.deepEqual(solve(), cold);
    const invalid = readStaged({
      ...stated.staging.staging,
      statements: [...stated.staging.staging.statements.filter(({ id }) => id !== "target"), reach("wrist", target, -1)],
    });
    assert.ok(!invalid.success);
    assert.ok(invalid.errors.some(({ kind }) => kind === "range"));
    assert.deepEqual(solve(), cold);
    assert.ok(meets(cold), JSON.stringify(cold.answers));
    assert.deepEqual(cold.limits, []);
    match(target, before);
  });

  test("antipodal orientations at entry keep the very same forward contact, and a changed foot moves", (): void => {
    const target = { ...ankle, rotation: { ...ankle.rotation, w: -1 } };
    const front = { ...target, position: { ...target.position, z: 0.1 } };
    const { solve, frame, stated } = request(createWalker(), reach("ankle", target), { ...reach("front", front), id: "touch" });
    const still = solve();
    assert.ok(meets(still));
    assert.deepEqual(still.pose, stated.pose);
    const entered = placePart(stated.staging, stated.pose, "a", "front");
    assert.equal(Vector.distance(entered.position, frame(still, "front").position), 0);
    const to = { x: 1.9, y: 0.25, z: 0.1 };
    const changed = request(createWalker(), goalOnPlace("move", atMoment("start"), onBody("a", "ankle"), to));
    const moved = changed.solve();
    assert.ok(meets(moved), JSON.stringify(moved.answers));
    assert.ok(Vector.distance(changed.frame(moved, "ankle").position, to) <= changed.stated.staging.staging.tolerance.distance);
  });

  test("a locked joint still reports ten degrees of excess when its own foot pose is retained", (): void => {
    const played = playStated({
      end: 1, bodies: [{ id: "a", rig: createWalker({ locked: true }), place: [2, 0, 0], values: { "rightUpperLeg.flexion": [0, 10] } }],
      statements: [],
    });
    const { limits } = acceptStaged(AutoMovieKinematicsStagingReporting.report({
      ...played, laid: null, masses: [], held: [], rounds: [], untested: [], assumed: [],
    }));
    const range = limits.find(({ limit }) => limit.part === "rightUpperLeg" && limit.field === "range");
    assert.ok(range, JSON.stringify(limits));
    const { outcome } = range.answer;
    assert.ok(outcome.type !== "met" && "remains" in outcome);
    assert.equal(Math.abs(outcome.remains.value), 10);
  });

  test("missing reach is measured independently of the demand and the bound on a material point", (): void => {
    const over: IAutoMovieVector3 = { x: 1.9, y: -0.2, z: 0 };
    const rig = createWalker({ side: { x: 0, y: 0, z: 1 } });
    const goal = goalOnPlace("far", atMoment("start"), onBody("a", "ankle"), over);
    for (const required of [false, true]) {
      const { solve, frame } = request(rig, { ...goal, required });
      const result = solve();
      const point = frame(result, "ankle").position;
      assert.ok(Math.abs(Vector.distance(point, over) - 0.3) <= 1e-14, JSON.stringify({ point, over }));
      assert.ok(!meets(result));
      assert.ok(result.answers.some(({ outcome }) =>
        outcome.type !== "met" && "remains" in outcome && Math.abs(Math.abs(outcome.remains.value) - 0.3) <= 1e-14));
    }
    const target = { ...ankle, position: { ...over, y: -0.3 } };
    const loose = reach("sole", target, 0.4);
    const strict = { ...reach("sole", target, 0.15), id: "nearer" };
    const one = request(rig, loose);
    const two = request(rig, loose, strict);
    const admitted = one.solve();
    const held = two.solve();
    assert.ok(meets(admitted));
    assert.ok(!meets(held));
    const opposed = held.answers.filter(({ outcome }) => outcome.type !== "met");
    assert.equal(opposed.length, 1, JSON.stringify(opposed));
    assert.equal(opposed[0]!.statement, two.stated.numbers.get("nearer"));
    const locked = request(createWalker({ locked: true }), goalOnPlace("up", atMoment("start"), onBody("a", "ankle"), { ...over, y: 0.3, z: 0.15 }));
    const missed = locked.solve();
    assert.ok(!meets(missed) && missed.limits.some(({ field }) => field === "range"), JSON.stringify(missed));
  });

  test("the leg does not acquire a load from a lock in a different branch of the skeleton", (): void => {
    const { stated, frame } = request(createWalker({ side: { x: -1, y: 0, z: 0 } }), reach("ankle", ankle));
    const props = askPose(stated);
    const samples = ["whole", "leg"].map((scope) => {
      const coordinates = Int32Array.from(stated.staging.bodies[0]!.rig.coordinates.flatMap(({ of }, i) =>
        scope === "whole" || of === "rightUpperLeg" || of === "rightLowerLeg" || of === "rightFoot" ? [i] : []));
      const solved = acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(stated, {
        part: { ...props.part, unknowns: [{ body: 0, root: false, coordinates }] },
        habits: Int32Array.from(coordinates.keys()),
      })));
      match(ankle, frame(solved, "ankle"));
      assert.ok(meets(solved));
      return { scope, limits: solved.limits, rounds: solved.rounds };
    });
    assert.ok(samples.every(({ limits }) => limits.length === 0), JSON.stringify(samples));
  });

  test("an independent forward witness admits each wrist rotation on both starting poses", (): void => {
    const samples = [];
    for (const direction of [-1, 1]) for (const pole of [true, false]) for (const entered of [true, false]) {
      const target = {
        position: { x: 1.7, y: 0.9, z: 0.3 },
        rotation: Rotation.multiply(turnBy("y", 90), turnBy("x", 35 * direction)),
      };
      const rig = createWalker(pole ? { pole: { x: 1, y: 0, z: 0 } } : {});
      const values = [
        { of: "rightLowerArm", axis: "flexion", value: 90 },
        { of: "rightLowerArm", axis: "twist", value: direction * 35 },
      ];
      const witness = stateBodies({ bodies: [{ id: "a", fixed: true, place: root, rig, values }], statements: [] });
      match(target, placePart(witness.staging, witness.pose, "a", "wrist"));
      const base = request(rig, reach("wrist", target));
      const solved = acceptStaged(AutoMovieKinematicsPoseSolve.solve(askPose(base.stated, {
        near: entered ? witness.pose : base.stated.pose,
        habits: Int32Array.from(base.stated.pose.bodies[0]!.values.keys()),
      })));
      const actual = base.frame(solved, "wrist");
      samples.push({
        direction, pole, entered, distance: Vector.distance(target.position, actual.position),
        angle: Rotation.angle(actual.rotation, target.rotation) * 180 / Math.PI,
        met: meets(solved), limits: solved.limits, rounds: solved.rounds, stopped: solved.stopped,
      });
    }
    assert.ok(samples.every(({ distance, angle, met }) => distance < 1e-12 && angle <= 0.01 && met), JSON.stringify(samples));
  });

  test("the entered ten degree excursion is located on the exact declared axis", (): void => {
    const rig = createWalker({ locked: true });
    const samples = [-10, 10].map((angle) => {
      const played = playStated({
        end: 1, bodies: [{ id: "a", rig, place: [2, 0, 0], values: { "rightUpperLeg.flexion": [0, angle] } }], statements: [],
      });
      const { limits } = acceptStaged(AutoMovieKinematicsStagingReporting.report({
        ...played, laid: null, masses: [], held: [], rounds: [], untested: [], assumed: [],
      }));
      return limits;
    });
    assert.ok(samples.every((limits) => limits.length === 1 && limits.every(({ limit, answer: { outcome } }) =>
      limit.part === "rightUpperLeg.flexion" && limit.field === "range" && limit.limit.value === 0 &&
      outcome.type !== "met" && "remains" in outcome && Math.abs(outcome.remains.value) === 10)), JSON.stringify(samples));
  });

  test("the chain reach and its proven shortfall are measured independently for all declarations", (): void => {
    const point = { x: 1.9, y: -0.2, z: 0 };
    const samples = [];
    for (const required of [true, false]) for (const pole of [true, false]) {
      const goal = goalOnPlace("far", atMoment("start"), onBody("a", "ankle"), point);
      const result = request(createWalker(pole ? { side: { x: 0, y: 0, z: 1 } } : {}), { ...goal, required });
      const solved = result.solve();
      const distance = Vector.distance(point, result.frame(solved, "ankle").position);
      samples.push({ required, pole, distance, answers: solved.answers, limits: solved.limits });
    }
    assert.ok(samples.every(({ distance, answers }) => Math.abs(distance - 0.3) <= 1e-14 &&
      answers.some(({ outcome }) => outcome.type !== "met" && "remains" in outcome && Math.abs(outcome.remains.value - 0.3) < 1e-14)),
    JSON.stringify(samples));
  });

  test("the common sole point keeps only the missed tighter requirement in either order", (): void => {
    const rig = createWalker({ side: { x: 0, y: 0, z: 1 } });
    const target = { ...ankle, position: { x: 1.9, y: -0.3, z: 0 } };
    const loose = reach("sole", target, 0.4);
    const strict = { ...reach("sole", target, 0.15), id: "nearer" };
    const samples = [[loose], [loose, strict], [strict, loose]].map((goals) => {
      const { solve, frame, stated } = request(rig, ...goals);
      const result = solve();
      const missed = result.answers.filter(({ outcome }) => outcome.type !== "met");
      return { distance: Vector.distance(frame(result, "sole").position, target.position),
        expected: stated.numbers.get("nearer"), missed, count: result.answers.length };
    });
    assert.ok(samples.every(({ distance, expected, missed, count }) => Math.abs(distance - 0.3) <= 1e-14 &&
      count > 0 && (expected === undefined ? missed.length === 0 : missed.length === 1 && missed[0]!.statement === expected)),
    JSON.stringify(samples));
  });

  test("locking the hip changes the attainable ankle region while preserving the demanded point", (): void => {
    const goal = { x: 1.9, y: 0.3, z: 0.15 };
    const samples = [false, true].map((locked) => {
      const { solve, frame } = request(createWalker({ locked }), goalOnPlace("up", atMoment("start"), onBody("a", "ankle"), goal));
      const solved = solve();
      return { locked, gap: Vector.distance(goal, frame(solved, "ankle").position), met: meets(solved),
        limits: solved.limits, answers: solved.answers };
    });
    assert.ok(samples.every(({ locked, gap, met, limits }) =>
      locked ? !met && limits.some(({ field }) => field === "range") : met && gap < 1e-12), JSON.stringify(samples));
  });

  test("a coaxial hand offset at roundoff scale leaves pronation to the forearm", (): void => {
    const hand = { x: -0.225, y: 0, z: -4.163336342344337e-17 };
    const target = { position: { x: 2 - 0.3 + hand.x + 0.15, y: 0.9, z: hand.z + 0.25 }, rotation: turnBy("x", 25) };
    const { solve, stated } = request(createWalker({ hand, pole: { x: 0, y: 0, z: -1 } }), reach("wrist", target));
    const result = solve();
    const twist = (part: string): number => {
      const i = stated.staging.bodies[0]!.rig.coordinates.findIndex(({ of, axis }) => of === part && axis === "twist");
      assert.ok(i >= 0);
      return result.pose.bodies[0]!.values[i]!;
    };
    assert.equal(twist("rightHand"), 0);
    assert.ok(Math.abs(twist("rightLowerArm")) > 10, JSON.stringify(result));
    assert.ok(result.answers.every(({ part, outcome }) => part !== "twist" || outcome.type === "met"));
  });
});
