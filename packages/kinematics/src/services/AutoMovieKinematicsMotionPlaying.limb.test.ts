import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStagingValue,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { askPose } from "../internal/test/askPose";
import { createWalker } from "../internal/test/limb/createWalker";
import { playStated } from "../internal/test/playStated";
import { stateBodies } from "../internal/test/stateBodies";
import { TRIAL_ORIGIN } from "../internal/test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../internal/test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../internal/test/trial/TRIAL_WORLD";
import { atMoment } from "../internal/test/trial/atMoment";
import { momentAt } from "../internal/test/trial/momentAt";
import { offsetFrom } from "../internal/test/trial/offsetFrom";
import { onBody } from "../internal/test/trial/onBody";
import { placeBody } from "../internal/test/trial/placeBody";
import { timeStaging } from "../internal/test/trial/timeStaging";
import { turnBy } from "../internal/test/trial/turnBy";
import { AutoMovieKinematicsFramePlaying } from "./AutoMovieKinematicsFramePlaying";
import { AutoMovieKinematicsMotionBounding } from "./AutoMovieKinematicsMotionBounding";
import { AutoMovieKinematicsMotionPlaying } from "./AutoMovieKinematicsMotionPlaying";
import { AutoMovieKinematicsMovementWriting } from "./AutoMovieKinematicsMovementWriting";
import { AutoMovieKinematicsPoseSolve } from "./AutoMovieKinematicsPoseSolve";
import { AutoMovieKinematicsStepPlaying } from "./AutoMovieKinematicsStepPlaying";

const root = { ...TRIAL_ORIGIN, position: { x: 2, y: 0, z: 0 } };

/** A declared trajectory, compiled before measuring the work of a seek. */
function move(
  keys: readonly (readonly [number, readonly IAutoMovieStagingValue[]])[],
  pace: "keyed" | "eased" = "keyed",
): IAutoMovieStagedMotion {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "transfer", end: atMoment("t" + (keys.length - 1)),
    bodies: [placeBody("a", createWalker(), { place: root }, true)],
    statements: [
      ...keys.map(([second], i) => momentAt("t" + i, second)),
      { type: "keys", body: "a", id: "poses", pace: { type: pace },
        keys: keys.map(([, values], i) => ({ at: atMoment("t" + i), values })) },
    ],
  });
  const played = AutoMovieKinematicsStepPlaying.play(timed, { counts: new Map(), durations: [], limits: new Map(), wanted: [] }, null, null);
  assert.equal(played.type, "played");
  return acceptStaged(AutoMovieKinematicsMovementWriting.write(timed, played.movement, { name: "given", loose: [] }));
}

function elbow(flexion: number, twist = 35): IAutoMovieStagingValue[] {
  return [
    { of: "rightLowerArm", axis: "flexion", value: flexion, rate: 0 },
    { of: "rightLowerArm", axis: "twist", value: twist, rate: 0 },
  ];
}

interface IReads {
  joints: number;
  constraints: number;
  names: number;
}

function countReads(): IReads {
  return { joints: 0, constraints: 0, names: 0 };
}

/**
 * The tree sweep opens the joint list once. Pose assembly asks for the
 * resolved constraints, whereas binding names reads the original materials.
 * Each getter returns the actual data to its reader.
 */
function observedRig(resolved: IAutoMovieResolvedRig, reads: IReads): IAutoMovieResolvedRig {
  const original: IAutoMovieRig = resolved.rig;
  assert.ok(original.joints && original.materials);
  return {
    ...resolved,
    get couplings(): IAutoMovieResolvedRig["couplings"] {
      ++reads.constraints;
      return resolved.couplings;
    },
    rig: {
      ...original,
      get joints(): NonNullable<IAutoMovieRig["joints"]> {
        ++reads.joints;
        return original.joints!;
      },
      get materials(): NonNullable<IAutoMovieRig["materials"]> {
        ++reads.names;
        return original.materials!;
      },
    },
  };
}

function observed(motion: IAutoMovieStagedMotion, reads: IReads): IAutoMovieStagedMotion {
  return {
    ...motion,
    bodies: motion.bodies.map((body: IAutoMovieStagedBody): IAutoMovieStagedBody => ({
      ...body,
      rig: observedRig(body.rig, reads),
    })),
  };
}

/** Check the FK of the actual reader, apart from compiling and bounding. */
function follow(motion: IAutoMovieStagedMotion) {
  const rig = motion.bodies[0]!.rig;
  const play = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion }));
  const at = (second: number, side: AutoMovieCompilerSide = "right"): IAutoMovieStagedSamplePresent => {
    const body = play.read({ second, side, rates: true }).bodies[0];
    assert.ok(body?.type === "present");
    return body;
  };
  const number = (of: string, axis: string): number => {
    const i = rig.coordinates.findIndex((item) => item.of === of && item.axis === axis);
    assert.ok(i >= 0);
    return i;
  };
  const place = (sample: IAutoMovieStagedSamplePresent, name: string): IAutoMovieRigidTransform => {
    const link = rig.links.findIndex(({ id }) => id === name);
    assert.ok(link >= 0);
    const [x, y, z, qx, qy, qz, qw] = sample.frames.subarray(7 * link, 7 * link + 7);
    return { position: { x: x!, y: y!, z: z! }, rotation: { x: qx!, y: qy!, z: qz!, w: qw! } };
  };
  return { at, number, place };
}

const bound = (motion: IAutoMovieStagedMotion, start: number, end: number) =>
  acceptStaged(AutoMovieKinematicsMotionBounding.bound({ motion, interval: { start, end }, bodies: null, links: false }))[0]!;

describe("Limb playback and closure", (): void => {
  test("a real pose request opens the constraints that playback leaves alone", (): void => {
    const stated: stateBodies.IStated = stateBodies({
      bodies: [{ id: "a", rig: createWalker(), place: root, fixed: true }],
      statements: [{
        type: "goal", id: "hold", when: { type: "moment", at: atMoment("start") },
        aim: { type: "frame", frame: onBody("a", "ankle"), in: offsetFrom(TRIAL_WORLD, { x: 1.9, y: 0.1, z: 0 }) },
      }],
    });
    const reads: IReads = countReads();
    const props: AutoMovieKinematicsPoseSolve.IProps = askPose(stated);
    const answer: AutoMovieKinematicsPoseSolve.ISolved = acceptStaged(AutoMovieKinematicsPoseSolve.solve({
      ...props,
      staging: {
        ...props.staging,
        bodies: props.staging.bodies.map((body: IAutoMovieResolvedBody): IAutoMovieResolvedBody => ({ ...body, rig: observedRig(body.rig, reads) })),
      },
    }));
    assert.ok(reads.constraints > 0);
    assert.ok(answer.answers.length > 0);
    assert.deepEqual(answer.pose, stated.pose);
  });

  test("two neutral controls unwind a held tool without resolving the pose at a seek", (): void => {
    const motion = move([[0, [{ of: "rightUpperArm", axis: "twist", value: -40, rate: 120 }]],
      [1, [{ of: "rightUpperArm", axis: "twist", value: -72, rate: -216 }]]]);
    const speed = bound(motion, 0, 1).turn;
    const reads: IReads = countReads();
    const { at, number } = follow(observed(motion, reads));
    assert.equal(reads.joints, 0);
    const axis = number("rightUpperArm", "twist");
    // Cubic Bezier controls -40, 0, 0, -72 degrees.
    assert.deepEqual([1, 0.5, 0, 1].map((t) => at(t).values[axis]), [-72, -14, -40, -72]);
    assert.equal(reads.joints, 4);
    assert.equal(reads.constraints, 0);
    assert.ok(speed * Math.PI / 180 >= 72 * Math.PI / 180);
  });

  test("a hundred wrist references share a rig binding only inside their reader", (): void => {
    const motion = move([[0, elbow(0, 0)], [1, elbow(90)]]);
    const frames = Array.from({ length: 100 }, () => onBody("a", "wrist"));
    const prepare = (held: IAutoMovieStagedMotion) => acceptStaged(AutoMovieKinematicsFramePlaying.prepare({
      motion: held, tolerance: 0.001, frames: [...frames, onBody("a", "ankle")],
    }));
    const reads: IReads = countReads();
    const live: IAutoMovieStagedMotion = observed(motion, reads);
    const one = prepare(live);
    assert.equal(reads.names, 1);
    const result = one.read({ second: 1 });
    assert.ok(result[0] && result[100]);
    for (let i = 0; i < 100; ++i) assert.deepEqual(result[i], result[0]);
    assert.notDeepEqual(result[100], result[0]);
    assert.equal(reads.names, 1);
    const two = prepare(live);
    const three = prepare(observed(structuredClone(motion), reads));
    assert.equal(reads.names, 3);
    assert.notEqual(one, two);
    assert.notEqual(one, three);
    assert.deepEqual(two.read({ second: 1 }), result);
    assert.deepEqual(three.read({ second: 1 }), result);
  });

  test("a grip keeps the entered tangent of transverse and axial tools", (): void => {
    const reads: IReads = countReads();
    const motion: IAutoMovieStagedMotion = observed(playStated({ end: 1, bodies: [{ id: "a", rig: createWalker(), place: [2, 0, 0] }], statements: [] }).motion, reads);
    const grip = onBody("a", "grip");
    const read = (frames: readonly typeof grip[]) => AutoMovieKinematicsFramePlaying.prepare({ motion, frames, tolerance: 0.001 });
    assert.equal(read([onBody("a", "missing")]).success, false);
    const pose = acceptStaged(read([grip]));
    for (const rotation of [{ x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2, w: 0 }, { x: 1, y: 0, z: 0, w: 0 }]) {
      const handle = { position: { x: 0, y: 0.01, z: 0 }, rotation };
      const tool = AutoMovieGeometryRigidTransform.prepareParent(handle)({ ...TRIAL_ORIGIN, position: { x: 1.33, y: 0.9, z: 0 } });
      const target = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, tolerance: 0.001,
        frames: [{ type: "offset", from: grip, by: AutoMovieGeometryRigidTransform.inverse(handle) }] }));
      const at = target.read({ second: 1 })[0]!.at;
      assert.ok(AutoMovieGeometryVector3.distance(at.position, tool.position) < 1e-12);
      assert.ok(AutoMovieGeometryQuaternion.angle(at.rotation, tool.rotation) < 1e-12);
      const tip = AutoMovieGeometryRigidTransform.preparePoint(at)({ x: 0.1, y: 0, z: 0 });
      const direction = AutoMovieGeometryVector3.subtract(tip, at.position);
      assert.ok(AutoMovieGeometryVector3.distance(direction, rotation.z ? { x: 0, y: 0, z: 0.1 } : { x: 0.1, y: 0, z: 0 }) < 1e-12);
      assert.ok(AutoMovieGeometryVector3.distance(AutoMovieGeometryRigidTransform.preparePoint(at)(handle.position), pose.read({ second: 1 })[0]!.at.position) < 1e-12);
    }
    assert.equal(reads.constraints, 0);
  });

  test("an arm keeps its elbow and rigid grip through the transfer and the tail", (): void => {
    for (const abduction of [90, 30]) {
      const chosen = [{ of: "rightUpperArm", axis: "abduction", value: abduction - 90, rate: 0 }, ...elbow(90, abduction === 90 ? 35 : 0)];
      const start = [{ of: "rightUpperArm", axis: "abduction", value: 0, rate: 0 }, ...elbow(0, 0)];
      const motion = move([[0, start], [1, start], [2, chosen], [3, chosen]]);
      const reads: IReads = countReads();
      const { at, place } = follow(observed(motion, reads));
      const target = acceptStaged(AutoMovieKinematicsFramePlaying.prepare({ motion, tolerance: 0.001, frames: [onBody("a", "grip")] }));
      const times = [1.5, 1.25, 1.75, 1.5];
      const expected = times.map((second) => target.read({ second })[0]!.at);
      const samples = times.map((second) => at(second));
      assert.equal(reads.joints, 4);
      assert.deepEqual(samples[0], samples[3]);
      for (const [i, sample] of samples.entries()) {
        const grip = AutoMovieGeometryRigidTransform.preparePoint(place(sample, "rightHand"))({ x: -0.07, y: 0, z: 0 });
        assert.ok(AutoMovieGeometryVector3.distance(grip, expected[i]!.position) < 1e-12);
      }
      const bend = AutoMovieGeometryVector3.add({ x: 2, y: 0.9, z: 0 }, AutoMovieGeometryQuaternion.rotateVector(turnBy("z", 90 - abduction), { x: -0.3, y: 0, z: 0 }));
      for (const sample of [at(2, "left"), at(2), at(3)])
        assert.ok(AutoMovieGeometryVector3.distance(place(sample, "rightLowerArm").position, bend) < 1e-12);
    }
  });

  test("four free pickup seeks use four sweeps and preserve the exact closure", (): void => {
    const motion = move([[0, elbow(0, 0)], [1, elbow(90)]]);
    const reads: IReads = countReads();
    const { at, number, place } = follow(observed(motion, reads));
    const axis = number("rightLowerArm", "flexion");
    const sampled = [0.5, 0.1, 0.9, 0.5].map((second) => at(second));
    assert.equal(reads.joints, 4);
    assert.deepEqual(sampled[0], sampled[3]);
    assert.ok(Math.abs(sampled[0]!.values[axis]! - 45) < 1e-8);
    const closed = place(at(1), "rightHand");
    const point = AutoMovieGeometryRigidTransform.preparePoint(closed)({ x: -0.07, y: 0, z: 0 });
    assert.ok(AutoMovieGeometryVector3.distance(point, { x: 1.7, y: 0.9, z: 0.37 }) < 1e-12);
  });

  test("free returns and repeated offers keep each hold, with no solver calls in the reader", (): void => {
    const rest = elbow(0, 0);
    const raised = elbow(90);
    const motion = move([[0, rest], [1, raised], [2, raised], [3, rest], [4, raised], [5, raised], [6, rest]]);
    const reads: IReads = countReads();
    const { at, number, place } = follow(observed(motion, reads));
    const axis = number("rightLowerArm", "flexion");
    // Cubics join the keys, so 90 (3 t^2 - 2 t^3) degrees lie behind t seconds from rest to rest.
    const beside = 0.00000269982;
    for (const start of [0, 3]) {
      const count: number = reads.joints;
      const angles = [0.0001, 2.9999, 2.5, 0.5].map((t) => at(start + t).values[axis]!);
      const checks = angles.map((angle, i) => Math.abs(angle - (i < 2 ? beside : 45)));
      assert.equal(reads.joints - count, 4);
      const holds = [1, 1.5, 2].map((t) => place(at(start + t), "rightHand").position);
      assert.ok(holds.every((point) => AutoMovieGeometryVector3.distance(point, { x: 1.7, y: 0.9, z: 0.3 }) < 1e-12));
      assert.ok(checks.every((error) => error < 1e-8), JSON.stringify({ start, angles, checks }));
    }
    assert.equal(reads.constraints, 0);
  });

  test("the prepared name table reads its materials once per independent reader", (): void => {
    const motion = move([[0, elbow(0, 0)], [1, elbow(90)]]);
    let accesses = 0;
    const metered = (source: IAutoMovieStagedMotion): IAutoMovieStagedMotion => ({
      ...source,
      bodies: source.bodies.map((body) => {
        const { materials } = body.rig.rig;
        assert.ok(materials);
        return { ...body, rig: { ...body.rig, rig: { ...body.rig.rig,
          get materials() {
            ++accesses;
            return materials;
          },
        } } };
      }),
    });
    const live = metered(motion);
    const names = Array.from({ length: 100 }, () => onBody("a", "wrist"));
    const open = (source: IAutoMovieStagedMotion) => acceptStaged(AutoMovieKinematicsFramePlaying.prepare({
      motion: source, frames: [...names, onBody("a", "ankle")], tolerance: 0.001,
    }));
    const first = open(live);
    assert.equal(accesses, 1);
    const seen = first.read({ second: 1 });
    assert.ok(seen[0] && seen[100]);
    assert.notDeepEqual(seen[0], seen[100]);
    assert.equal(seen.length, 101);
    for (const wrist of seen.slice(0, 100)) assert.deepEqual(wrist, seen[0]);
    assert.equal(accesses, 1);
    const second = open(live);
    const third = open(metered(structuredClone(motion)));
    assert.notEqual(first, second);
    assert.notEqual(first, third);
    assert.deepEqual(second.read({ second: 1 }), seen);
    assert.deepEqual(third.read({ second: 1 }), seen);
    assert.equal(accesses, 3);
  });

  test("a rest-to-rest eased offer has zero acceleration at both free ends", (): void => {
    const rest = elbow(0, 0);
    const raised = elbow(90);
    const motion = move([[0, rest], [1, raised], [2, raised], [3, rest], [4, raised], [5, raised], [6, rest]], "eased");
    const reads: IReads = countReads();
    const { at, number, place } = follow(observed(motion, reads));
    const axis = number("rightLowerArm", "flexion");
    const samples = [0, 3].map((start) => {
      const before: number = reads.joints;
      const angles = [0.0001, 2.9999, 2.5, 0.5].map((t) => at(start + t).values[axis]!);
      const count: number = reads.joints - before;
      const holds = [1, 1.5, 2].map((t) => AutoMovieGeometryVector3.distance(place(at(start + t), "rightHand").position, { x: 1.7, y: 0.9, z: 0.3 }));
      const rates = [0, 1, 2, 3].map((t) => at(start + t).rates?.[axis]);
      return { start, count, angles, holds, rates };
    });
    assert.equal(reads.constraints, 0);
    // The last piece slows as v (1 - x)^2 from at most 1.83 * 90 degrees per second. At its end the terms
    // v, -2 v and v cancel, after at most eight roundings of half a unit in the last place of 2 v.
    const rounding = 8 * (2 * 1.83 * 90) * Number.EPSILON / 2;
    assert.ok(samples.every(({ count, angles, holds, rates }) => count === 4 &&
      angles.every((angle, i) => Math.abs(angle - (i < 2 ? 0 : 45)) < 1e-8) &&
      holds.every((d) => d < 1e-12) &&
      rates.every((rate) => typeof rate === "number" && Math.abs(rate) <= rounding)), JSON.stringify(samples));
  });

  test("a clasp has no target solve on the free sides of its spatial interval", (): void => {
    const motion = move([[0, elbow(0, 0)], [0.5, elbow(45)], [1, elbow(90)], [2, elbow(90)], [2.5, elbow(45)], [3, elbow(0, 0)]]);
    const reads: IReads = countReads();
    const { at, number } = follow(observed(motion, reads));
    const axis = number("rightLowerArm", "flexion");
    const samples = [2.75, 0.25, 0, 3, 0.25].map((t) => at(t));
    assert.equal(reads.joints, 5);
    assert.deepEqual(samples[1], samples[4]);
    const angles = [0.5, 2.5, 0.75, 1.5, 2.25].map((t) => at(t).values[axis]!);
    assert.deepEqual(angles, [45, 45, 67.5, 90, 67.5]);
    assert.equal(reads.constraints, 0);
  });

  test("each of the 96 palm secants respects its speed bound and the middle hold is still", (): void => {
    const motion = move([[0, elbow(0, 0)], [1, elbow(90, 0)], [2, elbow(90, 0)], [3, elbow(0, 0)]]);
    const { at, place } = follow(motion);
    const point = (second: number) => place(at(second), "rightHand").position;
    for (const start of [0, 1, 2]) {
      const { speed } = bound(motion, start, start + 1);
      if (start === 1) assert.equal(speed, 0);
      let previous = point(start);
      for (let i = 1; i <= 32; ++i) {
        const current = point(start + i / 32);
        assert.ok(AutoMovieGeometryVector3.distance(current, previous) * 32 <= speed);
        previous = current;
      }
    }
  });

  test("the two ends and the guide of a flexed arm preserve every keyed angle and a positive rate bound", (): void => {
    const key = (flexion: number, abduction: number, twist: number, bend: number, roll: number, hand: number): IAutoMovieStagingValue[] => [
      { of: "rightUpperArm", axis: "flexion", value: flexion },
      { of: "rightUpperArm", axis: "abduction", value: abduction - 90 },
      { of: "rightUpperArm", axis: "twist", value: twist },
      ...elbow(bend, roll),
      { of: "rightHand", axis: "flexion", value: hand },
    ];
    const keys = [[0, key(60, 20, -30, 110, 40, 10)], [0.1, key(15, 25, -10, 45, 15, 0)], [0.2, key(0, 4, 0, 12, 0, 0)]] as const;
    const motion = move(keys);
    const { at, number } = follow(motion);
    for (const [second, row] of keys) {
      const sample = at(second);
      for (const { of, axis, value } of row) {
        assert.ok(typeof value === "number");
        assert.ok(Math.abs(sample.values[number(of, axis!)]! - value) < 1e-9);
      }
    }
    assert.ok(bound(motion, 0, 0.2).turn > 0);
  });
});
