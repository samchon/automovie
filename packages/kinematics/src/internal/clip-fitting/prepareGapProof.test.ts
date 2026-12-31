import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieClip,
  IAutoMovieClipFit,
  IAutoMovieClipMap,
  IAutoMovieQuaternion,
  IAutoMovieResolvedRig,
  IAutoMovieRigJointMotion,
  IAutoMovieTrack,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { acceptStaged } from "../test/acceptStaged";
import { createChain } from "../test/clip-fitting/createChain";
import { playClipFit } from "../test/clip-fitting/playClipFit";
import { recordChain } from "../test/clip-fitting/recordChain";
import type { IClipFrame } from "./IClipFrame";
import type { ILaidClip } from "./ILaidClip";
import { orderClipLeaders } from "./orderClipLeaders";
import { prepareClipFrames } from "./prepareClipFrames";
import { prepareClipJoints } from "./prepareClipJoints";
import { prepareClipLinks } from "./prepareClipLinks";
import { prepareClipRows } from "./prepareClipRows";
import { prepareGapProof } from "./prepareGapProof";
import { preparePlayedRates } from "./preparePlayedRates";
import { prepareSourceRates } from "./prepareSourceRates";
import { prepareWantedBody } from "./prepareWantedBody";
import { rateClipPoses } from "./rateClipPoses";
import { sweepClipLinks } from "./sweepClipLinks";
import { sweepClipPose } from "./sweepClipPose";
import { transferAttitudes } from "./transferAttitudes";

const STILL: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
const TOLERANCE = { distance: 0.002, angle: 0.2, time: 0.001 } as const;

const about = (axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion =>
  ({ ...AutoMovieGeometryVector3.scale(axis, AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(degrees / 2))), w: AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(degrees / 2)) });
const hinge = (most: number) => (): IAutoMovieRigJointMotion =>
  ({ type: "axes", axes: [{ id: "bend", motion: "turn", direction: X, range: { least: -most, most }, rest: 0 }] });
const admit = (rig: ReturnType<typeof createChain>): IAutoMovieResolvedRig =>
  acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
const mapOf = (height: number, more: Partial<IAutoMovieClipMap>): IAutoMovieClipMap => ({
  place: { in: { type: "world" }, turn: STILL, root: { position: { x: 0, y: height, z: 0 }, rotation: STILL } },
  pairs: [{ from: "root", to: "base", align: "attitude" }],
  chains: [], slides: [], channels: [], ends: [], contacts: [], scale: 1, pace: 1, ...more,
});
const PAIRED: Partial<IAutoMovieClipMap> = {
  pairs: [{ from: "root", to: "base", align: "attitude" }, { from: "link-0", to: "part-0", align: "attitude" }],
};
/** One link of 1 m that turns evenly about +X, with one key a second. */
const swing = (degrees: number, seconds: number = 1, begin: number = 0) => recordChain({
  lengths: [1], turn: (_, second) => about(X, begin + degrees * second), place: () => AutoMovieGeometryVector3.create(0, 1, 0),
  seconds, rate: 1, interpolation: "linear",
});
const moments: readonly number[] = Array.from({ length: 401 }, (_, index) => index / 400);

describe("A fit between the samples of its recording", (): void => {
  const fit = (
    recorded: { clip: IAutoMovieClip; links: ReturnType<typeof swing>["links"] }, rig: IAutoMovieResolvedRig, map: IAutoMovieClipMap,
  ): IAutoMovieClipFit => {
    const result = AutoMovieKinematicsClipFitting.fit({
      ...recorded, rig, body: "chain", from: { type: "instant", id: "start" }, map, tolerance: TOLERANCE,
    });
    assert.deepEqual((result.warnings ?? []).filter(({ kind }) => kind === "undecided"), []);
    return acceptStaged(result);
  };

  // With `x = p t (1 - t)` and `w = 1` the turn is `2 atan(x)`, which has its peak of 100 degrees at the middle.
  const peak: number = 4 * AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(50));
  const arch: IAutoMovieTrack = {
    channel: { kind: "node", node: "link-0", path: "rotation" }, times: [0, 1], interpolation: "cubicspline",
    values: [0, 0, 0, 0, 0, 0, 0, 1, peak, 0, 0, 0, -peak, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
  };
  test.each([
    { name: "once", most: 100, clip: swing(120).clip, law: (second: number) => 120 * second },
    {
      name: "twice", most: 80, clip: { ...swing(0).clip, tracks: [arch] },
      law: (second: number) => 2 * AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(peak * second * (1 - second), 1)),
    },
  ])("a joint stops at its range where the recording passes it $name between two keys", ({ most, clip, law }): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([1], hinge(most)));
    const answer: IAutoMovieClipFit = fit({ clip, links: swing(0).links }, rig, mapOf(1, PAIRED));
    const play = playClipFit(answer, rig);
    for (const second of moments) {
      const wanted: IAutoMovieQuaternion = about(X, Math.min(most, law(second)));
      assert.ok(AutoMovieGeometryMath.degrees(AutoMovieGeometryQuaternion.angle(play(second)("part-0").rotation, wanted)) <= TOLERANCE.angle, `${second}`);
    }
    assert.deepEqual(answer.report.clipped.map(({ coordinate }) => coordinate.of), ["part-0"]);
  });

  test("a chain that shares two turns ends each moment in the attitude of the recorded one", (): void => {
    const recorded = recordChain({
      lengths: [0.5, 0.5], turn: (link, second) => about(link ? Z : X, (link ? 70 : 80) * second), place: () => AutoMovieGeometryVector3.create(0, 1, 0),
      seconds: 1, rate: 1, interpolation: "linear",
    });
    const rig: IAutoMovieResolvedRig = admit(createChain([0.25, 0.4, 0.35]));
    const answer: IAutoMovieClipFit = fit(recorded, rig, mapOf(1, {
      chains: [{ from: ["link-0", "link-1"], to: ["part-0", "part-2"], align: "attitude" }],
    }));
    const play = playClipFit(answer, rig);
    for (const second of moments)
      assert.ok(AutoMovieGeometryMath.degrees(AutoMovieGeometryQuaternion.angle(
        play(second)("part-2").rotation, AutoMovieGeometryQuaternion.multiply(about(X, 80 * second), about(Z, 70 * second)),
      )) <= TOLERANCE.angle, `${second}`);
  });

  test("the points of an end and their velocities stay on the recorded arc", (): void => {
    const rig: IAutoMovieResolvedRig = admit(createChain([1]));
    const tip = { link: "link-0", at: { position: { x: 0, y: -1, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } };
    const answer: IAutoMovieClipFit = fit(swing(100), rig, mapOf(1, { ends: [{ end: "chain", carrier: "root", tip }] }));
    const path = answer.statements.find(({ id }) => id === "chain-chain");
    assert.ok(path?.type === "path" && path.course.type === "points");
    const keys = path.course.points.map(({ at, place, velocity }) => {
      assert.ok(at?.type === "instant" && typeof at.offset !== "object" && velocity);
      return {
        time: at.offset ?? 0,
        place: [Number(place.x), Number(place.y), Number(place.z)],
        velocity: [Number(velocity.x), Number(velocity.y), Number(velocity.z)],
      };
    });
    for (const second of moments) {
      const after: number = Math.max(1, keys.findIndex(({ time }) => time >= second));
      const [a, b] = [keys[after - 1]!, keys[after]!];
      const [x, y, z] = a.place.map((value, axis) => {
        const piece: Float64Array = new Float64Array(4);
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(piece, 0, b.time - a.time, value, a.velocity[axis]!, b.place[axis]!, b.velocity[axis]!);
        return AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 0, second - a.time);
      });
      const wanted: IAutoMovieVector3 = AutoMovieGeometryVector3.create(0, -AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(100 * second)), -AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(100 * second)));
      assert.ok(AutoMovieGeometryVector3.distance(AutoMovieGeometryVector3.create(x!, y!, z!), wanted) <= TOLERANCE.distance, `${second}`);
    }
  });

  test("a number of a rotation follows the sine that lies between its keys", (): void => {
    const rig: IAutoMovieResolvedRig = admit({
      ...createChain([1]), channels: [{ id: "glow", unit: "1", range: { least: 0, most: 10 }, rest: 1 }],
    });
    const answer: IAutoMovieClipFit = fit(swing(170), rig, mapOf(1, {
      channels: [{ node: "link-0", path: "rotation", component: 0, to: "glow", factor: 4, offset: 2, error: 0.01 }],
    }));
    const keys = answer.statements.flatMap((statement) => statement.type === "base" ? statement.keys : []).map(({ at, values }) => {
      const glow = values.find(({ of }) => of === "glow");
      assert.ok(glow && at.type === "instant" && typeof at.offset !== "object");
      return { time: at.offset ?? 0, value: Number(glow.value), rate: Number(glow.rate) };
    });
    for (const second of moments) {
      const after: number = Math.max(1, keys.findIndex(({ time }) => time >= second));
      const [a, b] = [keys[after - 1]!, keys[after]!];
      const piece: Float64Array = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(piece, 0, b.time - a.time, a.value, a.rate, b.value, b.rate);
      const wanted: number = 2 + 4 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(85 * second));
      assert.ok(Math.abs(AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 0, second - a.time) - wanted) <= 0.01, `${second}`);
    }
  });
});

/** Lay a recording through one sample a key and prepare the proof of its gaps, with counted readings. */
function prepare(recorded: ReturnType<typeof swing>, rig: IAutoMovieResolvedRig, map: IAutoMovieClipMap) {
  const props = { ...recorded, rig, body: "chain", from: { type: "instant" as const, id: "start" }, map, tolerance: TOLERANCE };
  const links = prepareClipLinks(props, (node, path) =>
    props.clip.tracks.find(({ channel }) => channel.kind === "node" && channel.node === node && channel.path === path));
  const compared: IClipFrame = {
    time: 0, jumps: false, numbers: new Float64Array(),
    ...sweepClipLinks(links, ({ rest, compare }) => ({ ...rest, rotation: compare })),
  };
  const values: Float64Array = new Float64Array(rig.coordinates.length);
  const { position: { x, y, z } } = map.place.root;
  const rested: Float64Array = sweepClipPose(rig, { root: Float64Array.of(x, y, z, 0, 0, 0, 1), values });
  const { joints } = prepareClipJoints(props, links, compared, rested);
  const led = orderClipLeaders(rig);
  const count = { reads: 0, solves: 0 };
  const read = prepareClipFrames(props.clip, links, []);
  const frames: readonly IClipFrame[] = props.clip.tracks[0]!.times.map((time) => read(time, false));
  const solve = (given: readonly IClipFrame[]) => transferAttitudes(props, links, joints, compared, given, values, 1, led, []).poses;
  const poses = solve(frames);
  const rates = rateClipPoses({
    props, frames, poses, channels: [], contactSides: undefined, keyTimes: undefined, travel: undefined, numbers: [],
    incoming: undefined, isMovedOnly: false,
  });
  const prove = prepareGapProof({
    props, links, joints, compared, numbers: [], channels: [], led, values, scale: 1,
    read: (time, jumps, stepTime) => {
      ++count.reads;
      return read(time, jumps, stepTime);
    },
    solve: (frame) => {
      ++count.solves;
      return solve([frame])[0]!;
    },
    sweep: (pose) => sweepClipPose(rig, pose),
  });
  const laid: ILaidClip = { frames, poses, rates, ends: [] };
  return { props, links, joints, compared, values, led, read, laid, prove, count };
}

describe("The proof of the gaps between samples", (): void => {
  const rig: IAutoMovieResolvedRig = admit(createChain([1], hinge(90)));

  test("slow gaps need no reading at all", (): void => {
    const { laid, prove, count } = prepare(swing(2, 4), rig, mapOf(1, PAIRED));
    const { open, spent, isUndecided } = prove(laid, 100);
    assert.deepEqual([open, isUndecided, spent.length, count], [[], false, 4, { reads: 0, solves: 0 }]);
    for (const { distance, angle } of spent)
      assert.ok(distance > 0 && distance <= TOLERANCE.distance / 2 && angle > 0 && angle <= TOLERANCE.angle / 2);
  });

  test("faster ones take as many readings for each gap however many there are, and none a second time", (): void => {
    const [short, long] = [2, 4].map((seconds) => {
      const { laid, prove, count } = prepare(swing(20, seconds), rig, mapOf(1, PAIRED));
      assert.deepEqual(prove(laid, 100).open, []);
      const { reads, solves } = count;
      assert.deepEqual([prove(laid, 100).open, count], [[], { reads, solves }]);
      assert.equal(solves, 0);
      return reads;
    });
    // The tip and its cubic have second rates of w^2 each. Eight parts of a gap leave w^2 / 256 < 0.5 mm for 20 degrees.
    assert.deepEqual([short, long], [2 * 7, 4 * 7]);
  });

  test("a waver that is back at the middle gets a sample there, or is told when none is left", (): void => {
    const { laid, prove } = prepare(swing(2, 1), rig, mapOf(1, PAIRED));
    // Ten more degrees a second at both ends add `10 t (1 - t) (1 - 2 t)`, which is 0 at both ends and at the middle.
    const rates = laid.rates.map((rate) => ({ ...rate, values: rate.values.map((value) => value + 10) }));
    const waver: ILaidClip = { ...laid, rates };
    assert.deepEqual([prove(waver, 1).open, prove(waver, 1).isUndecided], [[0.5], false]);
    assert.deepEqual([prove(waver, 0).open, prove(waver, 0).isUndecided], [[], true]);
    assert.deepEqual([...prove(waver, 0).retained], [0, 1]);
    assert.deepEqual([...prove(waver, 1).retained], []);
  });

  test("exhausted gaps keep both interior keys through a partial refinement", (): void => {
    const { laid, prove } = prepare(swing(2, 4), rig, mapOf(1, PAIRED));
    const rates = laid.rates.map((rate) => ({ ...rate, values: rate.values.map((value) => value + 10) }));
    const waver: ILaidClip = { ...laid, rates };
    assert.deepEqual([...prove(waver, 0).retained], [0, 1, 2, 3, 4]);
    const partial = prove(waver, 1);
    assert.deepEqual(partial.open, [0.5]);
    assert.deepEqual([...partial.retained], [1, 2, 3, 4]);
    assert.equal(partial.isUndecided, true);
  });

  test("a recording beyond the range asks for no samples, because none can come nearer", (): void => {
    const { laid, prove, count } = prepare(swing(20, 1, 40), admit(createChain([1], hinge(30))), mapOf(1, PAIRED));
    assert.deepEqual([prove(laid, 100).open, prove(laid, 100).isUndecided], [[], false]);
    assert.ok(count.solves > 0 && count.solves <= count.reads);
    // Both comparisons use the same dyadic grid. The finer one reads only new times.
    assert.ok(Number.isInteger(Math.log2(count.reads + 1)));
    const before = { ...count };
    assert.equal(prove(laid, 100).isUndecided, false);
    assert.deepEqual(count, before);
  });

  test.each([-1, 1])("the short side of an asymmetric hinge stops a recording in direction %i", (sign) => {
    const range = sign > 0 ? { least: -80, most: 10 } : { least: -10, most: 80 };
    const limited = admit(createChain([1], () => ({
      type: "axes", axes: [{ id: "bend", motion: "turn", direction: X, range, rest: 0 }],
    })));
    const { laid, prove, count } = prepare(swing(2 * sign, 1, 40 * sign), limited, mapOf(1, PAIRED));
    const result = prove(laid, 10);
    assert.deepEqual([result.open, result.isUndecided], [[], false]);
    assert.ok(count.solves > 0 && count.solves <= count.reads);
    for (const pose of laid.poses)
      assert.ok(Math.abs(pose.values[0]! - 10 * sign) <= TOLERANCE.angle);
    const before = { ...count };
    assert.deepEqual(prove(laid, 10), result);
    assert.deepEqual(count, before);
  });

  test("an unrestricted hinge cannot follow the recorded tilt of its own axis", () => {
    const limited = admit(createChain([1], () => ({
      type: "axes", axes: [{ id: "bend", motion: "turn", direction: Z, range: null, rest: 0 }],
    })));
    const { laid, prove, count } = prepare(swing(2, 1, 40), limited, mapOf(1, PAIRED));
    const proof = prove(laid, 10);
    assert.ok(count.solves > 0);
    assert.equal(proof.isUndecided, false);
    assert.deepEqual(proof.open, []);
    assert.deepEqual([...proof.retained], []);
  });

  test("a second hinge inherits the angular reach of its parent", () => {
    const recorded = recordChain({
      lengths: [0.5, 0.5], turn: (link, t) => about(X, link ? 20 + 2 * t : 20),
      place: () => AutoMovieGeometryVector3.create(0, 1, 0), seconds: 1, rate: 1, interpolation: "linear",
    });
    const chain = admit(createChain([0.5, 0.5], (link) => hinge(link ? 10 : 20)()));
    const { laid, prove, count } = prepare(recorded, chain, mapOf(1, {
      pairs: [...PAIRED.pairs!, { from: "link-1", to: "part-1", align: "attitude" }],
    }));
    const result = prove(laid, 10);
    assert.ok(count.solves > 0);
    assert.deepEqual([result.open, result.isUndecided], [[], false]);
    // Losing five degrees at the parent leaves avoidable error at the child.
    const poses = laid.poses.map((pose) => ({ ...pose, values: Float64Array.of(15, 10) }));
    assert.deepEqual(prove({ ...laid, poses }, 10).open, [0.5]);
  });

  test("a ball with free twist cannot exceed its swing cone", () => {
    const limited = admit(createChain([1], () => ({
      type: "ball", axis: Z, side: X,
      x: { range: { least: -10, most: 10 }, rest: 0 },
      y: { range: { least: -0.01, most: 0.01 }, rest: 0 },
      twist: { range: null, rest: 0 },
    })));
    const { laid, prove, count } = prepare(swing(2, 1, 40), limited, mapOf(1, PAIRED));
    const proof = prove(laid, 10);
    assert.ok(count.solves > 0);
    assert.deepEqual([proof.open, proof.isUndecided], [[], false]);
  });

  test("parallel and opposed unrestricted hinges preserve the same tilt bound", () => {
    for (const sign of [1, -1]) {
      const recorded = recordChain({
        lengths: [0.5, 0.5], turn: (link, t) => about(X, link ? 40 + 2 * t : 0),
        place: () => AutoMovieGeometryVector3.create(0, 1, 0), seconds: 1, rate: 1, interpolation: "linear",
      });
      const chain = admit(createChain([0.5, 0.5], (link) => ({
        type: "axes", axes: [{ id: "turn", motion: "turn", direction: { ...Z, z: link ? sign : 1 }, range: null, rest: 0 }],
      })));
      const { laid, prove, count } = prepare(recorded, chain, mapOf(1, {
        pairs: [...PAIRED.pairs!, { from: "link-1", to: "part-1", align: "attitude" }],
      }));
      const proof = prove(laid, 10);
      assert.deepEqual([proof.open, proof.isUndecided, [...proof.retained]], [[], false, []]);
      const before = { ...count };
      assert.deepEqual(prove(laid, 10), proof);
      assert.deepEqual(count, before);
      const poses = laid.poses.map((pose) => ({ ...pose, values: Float64Array.of(0, 20) }));
      assert.deepEqual(prove({ ...laid, poses }, 10).open, [0.5]);
    }
  });

  test("two square unrestricted hinges keep the angle between their axes and certify the missing one", () => {
    const limited = admit(createChain([1], () => ({
      type: "axes", axes: [
        { id: "bend", motion: "turn", direction: Z, range: null, rest: 0 },
        { id: "swing", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0 },
      ],
    })));
    const { laid, prove, count } = prepare(swing(2, 1, 40), limited, mapOf(1, PAIRED));
    const proof = prove(laid, 10);
    assert.ok(count.solves > 0);
    assert.deepEqual([proof.open, proof.isUndecided, [...proof.retained]], [[], false, []]);
    // A pose that turns away from the nearest one has an avoidable error.
    const poses = laid.poses.map((pose) => ({ ...pose, values: Float64Array.of(0, 20) }));
    assert.deepEqual(prove({ ...laid, poses }, 10).open, [0.5]);
  });

  test("a sampled residual alone cannot certify a missing axis between readings", () => {
    // The free swing about Y leaves no bound on the reach of the ball, although it cannot swing about X.
    const limited = admit(createChain([1], () => ({
      type: "ball", axis: Z, side: X,
      x: { range: { least: -0.01, most: 0.01 }, rest: 0 },
      y: { range: { least: -180, most: 180 }, rest: 0 },
      twist: { range: null, rest: 0 },
    })));
    const { laid, prove, count } = prepare(swing(2, 1, 40), limited, mapOf(1, PAIRED));
    const proof = prove(laid, 10);
    assert.ok(count.solves > 0);
    assert.equal(proof.isUndecided, true);
    assert.deepEqual([...proof.retained], [0, 1]);
    const before = { ...count };
    assert.deepEqual(prove(laid, 10), proof);
    assert.deepEqual(count, before);
  });

  test("the rates of a shared turn bound its first and second differences", (): void => {
    const recorded = recordChain({
      lengths: [0.5, 0.5], turn: (link, second) => about(link ? Z : X, (link ? 110 : 50) * second), place: () => AutoMovieGeometryVector3.create(0, 1, 0),
      seconds: 1, rate: 1, interpolation: "linear",
    });
    const own: IAutoMovieResolvedRig = admit(createChain([0.2, 0.55, 0.25]));
    const { props, links, joints, compared, values, led, read, laid } = prepare(recorded, own, mapOf(1, {
      chains: [{ from: ["link-0", "link-1"], to: ["part-0", "part-2"], align: "attitude" }],
    }));
    const shared = joints.filter(({ share, sources: [above] }) => share < 1 && above > 0);
    assert.ok(shared.length > 0, "a joint divides the turn between two recorded links that both move");
    const body = prepareWantedBody({ props, links, joints, compared, values, scale: 1 });
    const rows = prepareClipRows(laid.frames, laid.poses, laid.rates);
    const bounds = body.rate(
      laid.frames[0]!, prepareSourceRates(links)(0, 1), preparePlayedRates(own, led)(rows.sample(0), rows.sample(1), 1),
    );
    const step: number = 1 / 64;
    const placed = Array.from({ length: 65 }, (_, index) => body.place(read(index * step, false), laid.poses[0]!));
    const arms: readonly IAutoMovieVector3[] = [X, Z, AutoMovieGeometryVector3.create(0, 1, 0), AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.create(1, 1, 1)), AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.create(1, -1, 0))];
    for (const { link } of shared) {
      const { turn } = bounds[link]!;
      for (const arm of arms) {
        const ways: readonly IAutoMovieVector3[] = placed.map((row) => AutoMovieGeometryQuaternion.rotateVector(quaternionAt(row, 7 * link + 3), arm));
        // A divided difference is a mean of the rate, so the greatest rate is never below it.
        for (let index: number = 1; index + 1 < ways.length; ++index) {
          const [before, at, after] = [ways[index - 1]!, ways[index]!, ways[index + 1]!];
          assert.ok(AutoMovieGeometryVector3.distance(at, before) / step <= turn[1]! + 1e-9);
          assert.ok(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.add(before, after), at, -2)) / (step * step) <= turn[2]! + 1e-9);
        }
      }
    }
  });
});
