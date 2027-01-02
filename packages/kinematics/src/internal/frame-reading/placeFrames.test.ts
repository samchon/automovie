import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagingVelocity,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { BALL_AND_SLIDE_RIG } from "../test/BALL_AND_SLIDE_RIG";
import { EXCAVATOR_RIG } from "../test/EXCAVATOR_RIG";
import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { acceptStaged } from "../test/acceptStaged";
import { refuseStaged } from "../test/refuseStaged";
import { moveFrame } from "./moveFrame";
import { placeFrame } from "./placeFrame";
import { placeFrames } from "./placeFrames";

const STILL: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };
const { rotateVector, multiply, normalize, fromAxisAngleVector } = AutoMovieGeometryQuaternion;
const { add, addScaled, cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;

/** Bodies that all move and turn, seen a little before or after one moment. */
const bodies: readonly { readonly rig: IAutoMovieResolvedRig }[] = [EXCAVATOR_RIG, FOUR_LEGGED_RIG, BALL_AND_SLIDE_RIG]
  .map((rig) => ({ rig: acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig })) }));
const velocityOf = (body: number): Required<IAutoMovieStagingVelocity> => ({
  linear: { x: 0.7 - body, y: 0.2 * body, z: 1.1 }, angular: { x: 9 * body - 5, y: 31 - 20 * body, z: 12 },
});
const poseAt = (body: number, second: number): IAutoMovieResolvedPose.IBody => {
  const { rig } = bodies[body]!;
  const velocity = velocityOf(body);
  const rates: Float64Array = Float64Array.from(rig.coordinates, (one, index) => (one.motion === "slide" ? 0.3 : 24 - 5 * index));
  return {
    body, velocity, rates,
    root: {
      position: addScaled({ x: 3 * body, y: 0.4 * body, z: 2 - body }, velocity.linear, second),
      rotation: normalize(multiply(fromAxisAngleVector(scale(velocity.angular, (second * Math.PI) / 180)), fromAxisAngleVector({ x: 0.2, y: 0.5 * body, z: -0.1 }))),
    },
    values: Float64Array.from(rig.coordinates, (one, index) => one.rest + (one.motion === "slide" ? 0.1 : 6 - index) + second * rates[index]!),
  };
};
const sweepAt = (second: number): readonly AutoMovieKinematicsTreeSweep.ISweep[] =>
  bodies.map(({ rig }, body) => acceptStaged(AutoMovieKinematicsTreeSweep.sweep({ rig, pose: poseAt(body, second), want: { velocities: true, mass: true } })));
const place = (frames: readonly IAutoMovieResolvedFrame[], change: Partial<AutoMovieKinematicsFrameReading.IProps> = {}, second: number = 0) =>
  placeFrames({ bodies, relations: [], loose: [], frames, links: sweepAt(second), bases: null, kept: [], tolerance: 1e-3, ...change });

const fixed = (body: number, link: number, position: IAutoMovieVector3, rotation: IAutoMovieRigidTransform["rotation"] = STILL): IAutoMovieResolvedFrame =>
  ({ type: "fixed", body, link, site: -1, transform: { position, rotation } });
const derive = (rule: IAutoMovieResolvedFrameDerived["rule"], of: readonly IAutoMovieResolvedFrame[], named: readonly number[] = []): IAutoMovieResolvedFrameDerived =>
  ({ type: "derived", rule, of, bodies: Int32Array.from(named), statements: new Int32Array(), moment: rule.type === "held" ? 4 : -1 });
/** The rules name frames as the author wrote them. Only the resolved ones are read. */
const NAME = { type: "world", place: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } } as const;
const between = (of: readonly IAutoMovieResolvedFrame[], weights: readonly number[]): IAutoMovieResolvedFrameDerived =>
  derive({ type: "between", members: weights.map((weight) => ({ frame: NAME, weight })) }, of);
const aim = (from: IAutoMovieResolvedFrame, toward: IAutoMovieResolvedFrame, axis: IAutoMovieVector3, upright?: { axis: IAutoMovieVector3; toward: IAutoMovieVector3 }): IAutoMovieResolvedFrameDerived =>
  derive({ type: "aimed", from: NAME, toward: NAME, axis, ...(upright ? { upright } : {}) }, [from, toward]);

const HAND: IAutoMovieResolvedFrame = fixed(0, 4, { x: 0.1, y: -0.2, z: 0.8 }, normalize({ x: 0.1, y: 0.3, z: 0, w: 1 }));
const HOOF: IAutoMovieResolvedFrame = fixed(1, 3, { x: 0, y: -0.3, z: 0.1 }, normalize({ x: 0.2, y: 0, z: -0.4, w: 1 }));
const SHADE: IAutoMovieResolvedFrame = fixed(2, 2, { x: 0.2, y: 0.1, z: 0 });
const POST: IAutoMovieResolvedFrame = fixed(-1, -1, { x: -4, y: 1, z: 7 }, normalize({ x: 0, y: 0.7, z: 0, w: 1 }));
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const UP: { axis: IAutoMovieVector3; toward: IAutoMovieVector3 } = { axis: { x: 0.6, y: 0.8, z: 0 }, toward: { x: 0, y: 1, z: 0 } };
const KINDS: Readonly<Record<string, IAutoMovieResolvedFrame>> = {
  world: POST, hand: HAND, shade: SHADE,
  offset: derive({ type: "offset", from: NAME, by: { position: { x: 0.4, y: 0, z: -1 }, rotation: normalize({ x: 0, y: 0, z: 0.5, w: 1 }) }, shift: { y: 0.25 } }, [HAND]),
  carried: derive({ type: "carried", frame: NAME, from: NAME, to: NAME }, [HAND, HOOF, SHADE]),
  aligned: derive({ type: "aligned", place: NAME, attitude: NAME }, [HAND, HOOF]),
  mass: derive({ type: "mass", bodies: ["a", "b"] }, [], [0, 1]),
  between: between([HAND, HOOF, SHADE], [1, 2, 0.5]),
  least: aim(HAND, SHADE, Z),
  upright: aim(HOOF, HAND, Z, UP),
  back: aim(POST, HAND, scale(Z, -1), UP),
  nested: derive({ type: "offset", from: NAME, by: { position: { x: 0, y: 0, z: 0.3 }, rotation: STILL } }, [aim(between([HAND, SHADE], [1, 1]), derive({ type: "mass", bodies: ["b"] }, [], [1]), Z)]),
};

describe("Frames of every kind", (): void => {
  test("a fixed frame without speeds keeps the rated placement and the derivative route", () => {
    const links = sweepAt(0);
    const without = links.map((one) => ({ ...one, velocities: null }));
    const props = { bodies, relations: [], loose: [], links: without, bases: null, kept: [], tolerance: 1e-3 };
    const frame = fixed(0, 4, { x: -0, y: 1, z: -2 }, { x: 0, y: -0, z: 0, w: -1 });
    const rated = acceptStaged(place([frame], { links }))[0]!;
    assert.ok(rated.velocity);
    assert.deepEqual(place([frame], { links: without }), {
      success: true, value: [{ at: rated.at, velocity: null }],
    });
    const matrix = acceptStaged(placeFrame(props, frame));
    assert.equal(matrix.sources.length, 1);
    assert.deepEqual(acceptStaged(placeFrame(props, frame, true)), {
      at: matrix.at, given: null, sources: [],
    });
    without[0]!.frames[7 * 4] = without[0]!.frames[7 * 4]! + 1;
    const changed = acceptStaged(place([frame], { links: without }))[0]!;
    assert.notEqual(changed.at.position.x, rated.at.position.x);
    assert.deepEqual(changed.at, acceptStaged(place([frame], { links }))[0]!.at);
  });

  test("a velocity is the change over time", (): void => {
    const step: number = 1e-5;
    for (const [name, frame] of Object.entries(KINDS)) {
      const now = acceptStaged(place([frame]))[0]!;
      const [before, after] = [-step, step].map((second) => acceptStaged(place([frame], {}, second))[0]!.at);
      const moved: IAutoMovieVector3 = scale(subtract(after!.position, before!.position), 1 / (2 * step));
      const { x, y, z, w } = before!.rotation;
      const turn = multiply(after!.rotation, { x: -x, y: -y, z: -z, w });
      const turned: IAutoMovieVector3 = scale(turn, ((turn.w < 0 ? -2 : 2) * 180) / Math.PI / (2 * step));
      assert.ok(length(subtract(moved, now.velocity!.linear)) < 1e-6, `${name}: linear`);
      assert.ok(length(subtract(turned, now.velocity!.angular)) < 1e-4, `${name}: angular`);
    }
  });

  test("a carried frame keeps its local transform from its old carrier in the new one, and an aligned frame takes place and attitude from its two inputs", (): void => {
    const [carried, aligned, hand, hoof, shade] = acceptStaged(place([KINDS.carried!, KINDS.aligned!, HAND, HOOF, SHADE]));
    const localBefore = subtract(hand!.at.position, hoof!.at.position);
    const delta = normalize(multiply(shade!.at.rotation, AutoMovieGeometryQuaternion.inverse(hoof!.at.rotation)));
    assert.ok(length(subtract(carried!.at.position, add(shade!.at.position, rotateVector(delta, localBefore)))) < 1e-12);
    assert.ok(1 - Math.abs(AutoMovieGeometryQuaternion.dot(carried!.at.rotation, multiply(delta, hand!.at.rotation))) < 1e-12);
    assert.ok(length(subtract(aligned!.at.position, hand!.at.position)) < 1e-12);
    assert.ok(1 - Math.abs(AutoMovieGeometryQuaternion.dot(aligned!.at.rotation, hoof!.at.rotation)) < 1e-12);
  });

  test("carried with a held carrier and same-body duplicate sources keep exact velocities", (): void => {
    const keptAt: IAutoMovieRigidTransform = {
      position: { x: 1.2, y: -0.4, z: 0.7 },
      rotation: normalize({ x: 0.2, y: -0.3, z: 0.1, w: 0.9 }),
    };
    const heldCarrier: IAutoMovieResolvedFrame = derive(
      { type: "held", frame: NAME, at: { type: "edge", statement: "a", side: "end" } },
      [HOOF],
    );
    const heldCarried: IAutoMovieResolvedFrame = derive(
      { type: "carried", frame: NAME, from: NAME, to: NAME },
      [HAND, heldCarrier, SHADE],
    );
    const sameBodyCarried: IAutoMovieResolvedFrame = derive(
      { type: "carried", frame: NAME, from: NAME, to: NAME },
      [HAND, HOOF, HAND],
    );
    const sameBodyAligned: IAutoMovieResolvedFrame = derive(
      { type: "aligned", place: NAME, attitude: NAME },
      [HAND, HAND],
    );
    const step: number = 1e-5;
    for (const [label, frame, kept] of [
      ["held-carrier", heldCarried, [{ frame: heldCarrier, at: keptAt }]],
      ["same-body-carried", sameBodyCarried, []],
      ["same-body-aligned", sameBodyAligned, []],
    ] as const) {
      const now = acceptStaged(place([frame], { kept }))[0]!;
      const [before, after] = [-step, step].map(
        (second) => acceptStaged(place([frame], { kept }, second))[0]!.at,
      );
      const moved: IAutoMovieVector3 = scale(subtract(after!.position, before!.position), 1 / (2 * step));
      const { x, y, z, w } = before!.rotation;
      const turn = multiply(after!.rotation, { x: -x, y: -y, z: -z, w });
      const turned: IAutoMovieVector3 = scale(turn, ((turn.w < 0 ? -2 : 2) * 180) / Math.PI / (2 * step));
      assert.ok(length(subtract(moved, now.velocity!.linear)) < 1e-6, `${label}: linear`);
      assert.ok(length(subtract(turned, now.velocity!.angular)) < 1e-4, `${label}: angular`);
    }
  });

  test("an aimed axis meets its target, and the upright one stays as near to its direction as it can", (): void => {
    for (const [name, frame] of Object.entries({ least: KINDS.least!, upright: KINDS.upright!, back: KINDS.back! })) {
      assert.ok(frame.type === "derived" && frame.rule.type === "aimed");
      const [now, from, target] = acceptStaged(place([frame, ...frame.of]));
      const ahead: IAutoMovieVector3 = rotateVector(now!.at.rotation, frame.rule.axis);
      const way: IAutoMovieVector3 = subtract(target!.at.position, now!.at.position);
      assert.ok(length(cross(ahead, way)) < 1e-12 * length(way) * 10 && dot(ahead, way) > 0, name);
      if (frame.rule.upright) {
        // No other turn about the aim brings the upright axis nearer to its direction.
        const reached: number = dot(rotateVector(now!.at.rotation, UP.axis), UP.toward);
        for (const turn of [-0.01, 0.01, 1, 3])
          assert.ok(dot(rotateVector(multiply(fromAxisAngleVector(scale(ahead, turn)), now!.at.rotation), UP.axis), UP.toward) < reached, name);
      } else {
        const angle: number = AutoMovieGeometryQuaternion.angle(from!.at.rotation, now!.at.rotation);
        const needed: number = AutoMovieGeometryMath.acos(dot(rotateVector(from!.at.rotation, frame.rule.axis), ahead));
        assert.ok(Math.abs(angle - needed) < 1e-6, `${angle} against ${needed}`);
      }
    }
  });

  test("the mean attitude is the nearest one, whatever the order and the signs", (): void => {
    const { rotation } = acceptStaged(place([KINDS.between!]))[0]!.at;
    const members = acceptStaged(place([HAND, HOOF, SHADE])).map(({ at }) => at.rotation);
    const far = (one: IAutoMovieRigidTransform["rotation"]): number => members.reduce((sum, member, index) => {
      const projection = AutoMovieGeometryQuaternion.dot(one, member);
      return sum - [1, 2, 0.5][index]! * projection * projection;
    }, 0);
    for (let trial: number = 1; trial < 200; ++trial) {
      const other = normalize(multiply(fromAxisAngleVector({ x: 0.1 * AutoMovieGeometryMath.sin(trial), y: 0.1 * AutoMovieGeometryMath.sin(2.3 * trial), z: 0.1 * AutoMovieGeometryMath.cos(5.1 * trial) }), rotation));
      assert.ok(far(other) > far(rotation));
    }
    const exchanged = acceptStaged(place([between([SHADE, HAND, HOOF], [0.5, 1, 2])]))[0]!.at.rotation;
    assert.ok(1 - Math.abs(AutoMovieGeometryQuaternion.dot(exchanged, rotation)) < 1e-14);
    assert.ok(exchanged.w * rotation.w > 0);
  });

  test("a common mass takes in what the bodies carry, and nothing that carries them", (): void => {
    const alone: IAutoMovieResolvedFrame = derive({ type: "mass", bodies: ["a"] }, [], [0]);
    const mean = (numbers: readonly number[]): IAutoMovieVector3 => {
      const masses = numbers.map((body) => sweepAt(0)[body]!.mass!);
      const total: number = masses.reduce((sum, { mass }) => sum + mass, 0);
      return masses.reduce((sum, { mass, centre }) => addScaled(sum, centre, mass / total), { x: 0, y: 0, z: 0 });
    };
    const read = (relations: AutoMovieKinematicsFrameReading.IProps["relations"]): IAutoMovieVector3 => acceptStaged(place([alone], { relations }))[0]!.at.position;
    assert.ok(length(subtract(read([]), mean([0]))) < 1e-12);
    assert.ok(length(subtract(read([{ a: HAND, b: HOOF, lead: 1 }, { a: SHADE, b: HOOF, lead: 0 }]), mean([0, 1, 2]))) < 1e-12);
    assert.ok(length(subtract(read([{ a: HOOF, b: HAND, lead: 1 }]), mean([0]))) < 1e-12);
  });

  test("a frame of another moment, of the bases and of a loose part is taken as it is given", (): void => {
    const at: IAutoMovieRigidTransform = { position: { x: 1, y: 2, z: 3 }, rotation: STILL };
    const held: IAutoMovieResolvedFrame = derive({ type: "held", frame: NAME, at: { type: "edge", statement: "a", side: "end" } }, [HAND]);
    const [stays] = acceptStaged(place([structuredClone(held)], { kept: [{ frame: held, at }] }));
    assert.deepEqual(stays, { at, velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } } });

    const base: IAutoMovieResolvedFrame = derive({ type: "base", frame: { type: "body", body: "a", frame: "b" } }, [HAND]);
    const [now, laid] = [acceptStaged(place([HAND]))[0]!, acceptStaged(place([base], { links: sweepAt(1), bases: sweepAt(0) }))[0]!];
    assert.deepEqual(laid, now);

    const loose: IAutoMovieResolvedFrame = { type: "loose", body: 1, site: 0, transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } };
    const [cloth, beside] = acceptStaged(place([loose, between([loose, HAND], [1, 1])], { loose: [{ frame: loose, at, velocity: null }] }));
    assert.deepEqual([cloth!.at.position, cloth!.velocity, beside!.velocity], [at.position, null, null]);
    assert.ok(length(subtract(beside!.at.position, scale(add(at.position, now.at.position), 0.5))) < 1e-12);
  });

  test("a rule that names no single attitude is drawn with the assumed one, and told", (): void => {
    const back: IAutoMovieRigidTransform["rotation"] = { x: 0, y: 1, z: 0, w: 0 };
    const opposite: IAutoMovieResolvedFrame = fixed(-1, -1, { x: 0, y: 0, z: 0 }, back);
    const origin: IAutoMovieResolvedFrame = fixed(-1, -1, { x: 0, y: 0, z: 0 });
    const Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    const above: IAutoMovieResolvedFrame = fixed(-1, -1, { x: 0, y: 5, z: 0 });
    const [hand] = acceptStaged(place([HAND]));
    const cases: readonly (readonly [frame: IAutoMovieResolvedFrame, expected: IAutoMovieRigidTransform["rotation"]])[] = [
      [aim(HAND, HAND, Z), hand!.at.rotation],
      // Half a turn about +Y, or about +X where +Y itself is aimed.
      [aim(origin, fixed(-1, -1, { x: 0, y: 0, z: -2 }), Z), { x: 0, y: 1, z: 0, w: 0 }],
      [aim(origin, fixed(-1, -1, { x: 0, y: -2, z: 0 }), Y), { x: 1, y: 0, z: 0, w: 0 }],
      // The least turn that brings +Z to +Y is a quarter turn about -X.
      [aim(origin, above, Z, { axis: Y, toward: Y }), normalize({ x: -1, y: 0, z: 0, w: 1 })],
      [aim(origin, above, Z, { axis: Z, toward: Z }), normalize({ x: -1, y: 0, z: 0, w: 1 })],
      [between([origin, opposite], [1, 1]), STILL],
      [between([origin, opposite, opposite], [2, 1, 1]), STILL],
    ];
    for (const [frame, expected] of cases)
      for (const [asked, outer] of [[frame, STILL], [derive({ type: "offset", from: NAME, by: { position: { x: 0, y: 0, z: 1 }, rotation: back } }, [frame]), back]] as const) {
        const answer = place([POST, asked]);
        const [, placed] = acceptStaged(answer);
        assert.ok(1 - Math.abs(AutoMovieGeometryQuaternion.dot(placed!.at.rotation, multiply(expected, outer))) < 1e-12, JSON.stringify(asked));
        assert.ok(placed!.velocity && [placed!.velocity.linear, placed!.velocity.angular].every((one) => Math.abs(length(one)) < Infinity));
        assert.deepEqual((answer.warnings ?? []).map(({ kind, severity, segments }) => [kind, severity, segments]), [["missing", "warning", ["frames", 1]]]);
      }
  });

  test("each use of an ambiguous frame has a finding, also before a failed placement", () => {
    const frame = aim(HAND, HAND, Z);
    const missing = derive({ type: "base", frame: { type: "body", body: "a", frame: "b" } }, [HAND]);
    const reused = place([frame, POST, frame]);
    const separate = place([frame, POST, structuredClone(frame)]);
    assert.ok(reused.success && separate.success);
    assert.equal(reused.value[0], reused.value[2]);
    assert.deepEqual(reused, separate);
    assert.deepEqual(reused.warnings?.map(({ segments }) => segments), [["frames", 0], ["frames", 2]]);
    const failed = place([frame, POST, frame, missing, frame]);
    assert.ok(!failed.success);
    assert.deepEqual(failed.warnings, reused.warnings);
    assert.deepEqual(failed.errors.map(({ segments }) => segments), [["frames", 3]]);
  });

  test("a frame without a place is told by its number", (): void => {
    const cases: readonly (readonly [frame: IAutoMovieResolvedFrame, change: Partial<AutoMovieKinematicsFrameReading.IProps>])[] = [
      [HAND, { links: [null, null, null] }],
      [derive({ type: "mass", bodies: ["a"] }, [], [0]), { links: sweepAt(0).map((one) => ({ ...one, mass: null })) }],
      [derive({ type: "held", frame: NAME, at: { type: "edge", statement: "a", side: "end" } }, [HAND]), {}],
      [derive({ type: "base", frame: { type: "body", body: "a", frame: "b" } }, [HAND]), {}],
      [{ type: "loose", body: 1, site: 0, transform: { position: { x: 0, y: 0, z: 0 }, rotation: STILL } }, {}],
    ];
    for (const [frame, change] of cases) {
      const [finding] = refuseStaged(place([POST, frame], change));
      assert.deepEqual([finding?.kind, finding?.segments], ["missing", ["frames", 1]], JSON.stringify(frame));
    }
  });
});

test("a nested frame carries just one twist without losing a source or its warnings", () => {
  for (const depth of [2, 8, 16]) {
    let frame = KINDS.carried!;
    for (let index = 0; index < depth; ++index)
      frame = derive({ type: "offset", from: NAME, by: {
        position: { x: 0.01, y: -0.02, z: 0.03 }, rotation: STILL,
      } }, [frame]);
    const links = sweepAt(0);
    const props = { bodies, relations: [], loose: [], links, bases: null, kept: [], tolerance: 1e-3 };
    const matrix = acceptStaged(placeFrame(props, frame));
    const moved = acceptStaged(placeFrame(props, frame, true));
    assert.deepEqual(moved.at, matrix.at);
    assert.equal(matrix.sources.length, 3);
    assert.equal(moved.sources.length, 0);
    assert.equal(moved.given?.length, 6);
    const expected = moveFrame(links, matrix)!;
    const actual = acceptStaged(placeFrames({ ...props, frames: [frame] }))[0]!.velocity!;
    assert.ok(length(subtract(actual.linear, expected.linear)) <= 1e-12);
    assert.ok(length(subtract(actual.angular, expected.angular)) <= 1e-12);
    const without = links.map((one, i) => i === 1 ? { ...one, velocities: null } : one);
    assert.equal(acceptStaged(placeFrames({ ...props, links: without, frames: [frame] }))[0]!.velocity, null);
  }
});
