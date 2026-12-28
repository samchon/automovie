import { AutoMovieGeometryMath as M, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type { IAutoMovieRigJointMotion, IAutoMovieTrack } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { createChain } from "../test/clip-fitting/createChain";
import { playClipFit } from "../test/clip-fitting/playClipFit";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { guardClipTurns } from "./guardClipTurns";
import { keyClipPoses } from "./keyClipPoses";
import { listClipSeconds } from "./listClipSeconds";
import { prepareClipFrames } from "./prepareClipFrames";
import { prepareClipLinks } from "./prepareClipLinks";
import { prepareClipNeighbours } from "./prepareClipNeighbours";
import { sampleClip } from "./sampleClip";
import { settleClipLinks } from "./settleClipLinks";
import { turnAbout } from "./turnAbout";
import { writeClipStatements } from "./writeClipStatements";

const x = { x: 1, y: 0, z: 0 };
const axis = { x: 0, y: -1, z: 0 };
const freedom = { rest: 0, range: { least: -90, most: 90 } };
const rest = { translation: TRIAL_ORIGIN.position, rotation: Q.identity(), scale: { x: 1, y: 1, z: 1 } };
const ball = (most: number): IAutoMovieRigJointMotion => ({
  type: "ball", axis, side: x, x: freedom, y: freedom, twist: freedom,
  border: { pole: axis, from: x, rows: [{ at: 0, most }] },
  twistBySwing: [{ x: 0, y: 0, range: { least: -5, most: 5 } }],
});

function request(motion: IAutoMovieRigJointMotion, track: IAutoMovieTrack): AutoMovieKinematicsClipFitting.IProps {
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: createChain([1], () => motion) }));
  return {
    body: "arm", from: atMoment("start"), rig,
    links: [{ id: "root", parent: null, rest }, { id: "hand", parent: "root", rest }],
    clip: { id: "turn", name: null, duration: 1, loop: "none", tracks: [track] },
    map: {
      place: { in: { type: "world" }, root: TRIAL_ORIGIN, turn: Q.identity() },
      pairs: [{ from: "hand", to: "part-0", align: "attitude" }],
      slides: motion.type === "axes" ? [{ from: "hand", to: "part-0", scale: 1 }] : [],
      chains: [], channels: [], ends: [], contacts: [], scale: 1, pace: 1,
    },
    tolerance: { distance: 0.001, angle: 0.001, time: 0.001 },
  };
}

test("key reduction never takes a velocity stencil through an event", () => {
  const frames = [0, 1, 2, 3, 3, 3.5, 4, 4, 5, 6, 7].map((time, i) => ({
    time, jumps: i === 3 || i === 6,
  }));
  for (const keys of [new Set([0, 2, 3, 4, 6]), new Set([1, 2, 5, 6, 7]), new Set<number>()]) {
    const lookup = prepareClipNeighbours(frames, keys);
    for (const i of frames.keys()) for (const side of [-1, 1] as const) {
      const expected: number[] = [];
      for (let j = i + side; j >= 0 && j < frames.length && expected.length < 2; j += side) {
        if (frames[Math.min(j, j - side)]!.jumps) break;
        if (keys.has(frames[j]!.time)) expected.push(j);
      }
      assert.deepEqual(lookup(i, side), expected);
    }
  }
});

test.each([32, 64])("key reduction finds the two nearest source keys without walking %i contact edges per side", (count) => {
  const props = request(ball(90), {
    channel: { kind: "node", node: "hand", path: "rotation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0, 0, 1],
  });
  const empty = new Float64Array();
  const firm = Array.from({ length: count + 1 }, (_, i) => i);
  const frames = firm.map((i) => ({
    time: i / count, jumps: false, places: empty, turns: empty, mirrors: empty, numbers: empty,
  }));
  const poses = firm.map((i) => ({
    root: Float64Array.of(0, 0, 0, 0, 0, 0, 1), values: Float64Array.of(i / count, 0, 0),
  }));
  const sides = new Map(firm.map((i) => [i, new Map<number, -1 | 1>([[0, 1], [1, -1]])]));
  let lookups = 0;
  const keys = new Set([0, 1]);
  const has = keys.has.bind(keys);
  keys.has = (t) => { ++lookups; return has(t); };
  const answer = keyClipPoses(props, frames, poses, firm.map(() => empty), () => empty, firm, sides, keys);
  assert.deepEqual(answer.kept, firm);
  assert.ok(answer.rates.every(({ values }) => values[0] === 1));
  assert.ok(lookups <= 6 * (count + 1), String(lookups));
});

test.each([32, 64])("sample refinement visits each stationary tail interval locally at %i keys", (count) => {
  const times = Array.from({ length: count + 1 }, (_, i) => i / count);
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "rotation" }, interpolation: "cubicspline", times,
    values: times.flatMap((_, i) => [
      0, 0, i === 1 ? -8 * count : 0, 0, 0, 0, 0, 1, 0, 0, i === 0 ? 8 * count : 0, 0,
    ]),
  });
  const links = prepareClipLinks(props);
  const read = prepareClipFrames(props.clip, links, []);
  let visits = 0;
  const result = sampleClip((t, jumps) => {
    const frame = read(t, jumps);
    return { ...frame, get jumps() { if (t > 0.5) ++visits; return frame.jumps; } };
  }, links, [], listClipSeconds(props, links, []), props.tolerance);
  const measured = visits;
  assert.ok(result.length > times.length);
  assert.deepEqual(result.slice(-count / 2).map(({ time }) => time), times.slice(-count / 2));
  assert.ok(measured > 0 && measured <= 5 * count, String(measured));
});

test.each([16, 32])("turn refinement leaves the distant tail of %i intervals alone", (count) => {
  const times = Array.from({ length: count + 1 }, (_, i) => i / count);
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "rotation" }, interpolation: "cubicspline", times,
    values: times.flatMap((_, i) => [
      0, 0, i === 1 ? -count / 1024 : 0, i === 1 ? 16 * count : 0, 0, 0, 0, 1,
      0, 0, i === 0 ? count / 1024 : 0, i === 0 ? -16 * count : 0,
    ]),
  });
  const links = prepareClipLinks(props);
  const read = prepareClipFrames(props.clip, links, []);
  let visits = 0;
  const frames = times.map((t, i) => {
    const frame = read(t, false);
    return { ...frame, get turns() { if (i > count / 2) ++visits; return frame.turns; } };
  });
  const result = guardClipTurns(frames, read, { link: 0, share: 1, sources: [0, 0], rest: Q.identity() },
    links, read(0, false), Q.identity(), false, 0.2);
  assert.ok(result.frames.length > frames.length && !result.unresolved);
  assert.ok(visits > 0 && visits <= count, String(visits));
});

test.each([16, 32])("redundant constant directions need no interior pose reads in %i pieces", (count) => {
  const times = Array.from({ length: count + 1 }, (_, i) => i / count);
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "rotation" }, interpolation: "cubicspline", times,
    values: times.flatMap(() => [0, 0, 0, -count, 0, 0, 0, 1, 0, 0, 0, count]),
  });
  const links = prepareClipLinks(props);
  const read = prepareClipFrames(props.clip, links, []);
  let visits = 0;
  const frames = sampleClip((t, jumps) => {
    ++visits;
    return read(t, jumps);
  }, links, [], listClipSeconds(props, links, []), props.tolerance);
  assert.ok(frames.every(({ turns }) => turns[3] === 1));
  assert.equal(acceptStaged(AutoMovieKinematicsClipFitting.fit(props)).report.keys, 2);
  assert.ok(visits > 0 && visits <= times.length, String(visits));
});

test.each([16, 32])("redundant constant source keys need only the two ends at %i intervals", (count) => {
  const times = Array.from({ length: count + 1 }, (_, i) => i / 2048);
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "translation" },
    interpolation: "cubicspline", times, values: times.flatMap(() => [0, 0, 0, 1, 2, 3, 0, 0, 0]),
  });
  assert.deepEqual(listClipSeconds(props, prepareClipLinks(props), []),
    [{ time: 0, jumps: false }, { time: 1, jumps: false }]);
});

test.each([32, 64])("coordinate naming reads channels and their tracks once per fit at %i entries", (count) => {
  const ids = Array.from({ length: count }, (_, i) => `glow-${i}`);
  const props = request(ball(90), {
    channel: { kind: "node", node: "hand", path: "rotation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0, 0, 1],
  });
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    ...createChain([1], () => ball(90)),
    channels: ids.map((id) => ({ id, unit: "1", range: null, rest: 0 })),
  } }));
  let names = 0;
  let nodes = 0;
  const tracks: IAutoMovieTrack[] = ids.map((id, i) => ({
    channel: { kind: "node", get node() { ++nodes; return id; }, path: "weights" },
    interpolation: "linear", times: [0, 1], values: [i, i + 1],
  }));
  const answer = acceptStaged(AutoMovieKinematicsClipFitting.fit({
    ...props, clip: { ...props.clip, tracks },
    rig: { ...rig, coordinates: rig.coordinates.map((one) => ({
      ...one, get of() { ++names; return one.of; },
    })) },
    map: {
      ...props.map, channels: ids.map((id) => ({
        node: id, path: "weights", component: 0, to: id, factor: 1, offset: 0, error: 0.001,
      })),
    },
  }));
  const base = answer.statements.find((s) => s.type === "base");
  assert.ok(base?.type === "base");
  assert.deepEqual(base.keys.at(-1)!.values.map(({ of, value }) => [of, value]), ids.map((id, i) => [id, i + 1]));
  assert.ok(names <= 16 * count && nodes <= 16 * count, JSON.stringify({ count, names, nodes }));
});

test("coordinate naming visits the rig once for both eight and sixteen emitted keys", () => {
  const props = request(ball(90), {
    channel: { kind: "node", node: "hand", path: "rotation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0, 0, 1],
  });
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    ...createChain([1, 1], (i) => i === 1 ? ball(90) : {
      type: "axes", axes: [{ id: "bend", motion: "turn", direction: x, ...freedom }],
    }),
    channels: [{ id: "glow", unit: "1", range: null, rest: 0 }],
  } }));
  const names = rig.coordinates.map(({ of, axis }) =>
    axis === null || rig.coordinates.filter((one) => one.of === of).length === 1 ? { of } : { of, axis });
  assert.deepEqual(names[0], { of: "part-0" });
  assert.deepEqual(names[4], { of: "glow" });
  const moved = [4, 2, 0, 3, 1];
  const counts: number[] = [];
  for (const count of [8, 16]) {
    let reads = 0;
    const coordinates = new Proxy(rig.coordinates, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const kept = Array.from({ length: count }, (_, i) => i);
    const frames = kept.map((i) => ({
      time: i / (count - 1), jumps: false, places: new Float64Array(), turns: new Float64Array(),
      mirrors: new Float64Array(), numbers: new Float64Array(),
    }));
    const poses = kept.map((i) => ({
      root: Float64Array.of(0, 0, 0, 0, 0, 0, 1), values: Float64Array.of(i, 7, 2 * i, -i, 3 * i),
    }));
    const rates = kept.map(() => ({
      travel: new Float64Array(3), turning: new Float64Array(3), values: Float64Array.of(1, 4, 2, -1, 3),
    }));
    const statements = writeClipStatements({ ...props, rig: { ...rig, coordinates } }, frames, [], [], [], [],
      { kept, poses, rates, distance: 0, angle: 0 }, moved, 2);
    const base = statements.find((s) => s.type === "base");
    assert.ok(base?.type === "base");
    assert.equal(base.keys.length, count);
    for (const [i, key] of base.keys.entries())
      assert.deepEqual(key.values, moved.filter((c) => i === 0 || c !== 1).map((c) => ({
        ...names[c]!, value: poses[i]!.values[c]!, rate: c === 1 ? 0 : rates[i]!.values[c]! / 2,
      })));
    counts.push(reads);
  }
  assert.deepEqual(counts, [moved.length, moved.length]);
});

test("the fitted base and start obey the measured swing and twist at the clipped pose", () => {
  for (const [around, limit] of [[x, 10], [axis, 5]] as const) {
    const q = turnAbout(around, M.radians(30));
    const row = [q.x, q.y, q.z, q.w];
    const props = request(ball(10), {
      channel: { kind: "node", node: "hand", path: "rotation" },
      interpolation: "linear", times: [0, 1], values: [...row, ...row],
    });
    const fit = acceptStaged(AutoMovieKinematicsClipFitting.fit(props));
    const wanted = turnAbout(around, M.radians(limit));
    const play = playClipFit(fit, props.rig);
    for (const second of [0, 0.5, 1])
      assert.ok(M.degrees(Q.angle(play(second)("part-0").rotation, wanted)) < 0.001);
    assert.ok(fit.start.values?.some(({ value }) => Math.abs(Number(value) - limit) < 1e-9));
    assert.ok(fit.report.clipped.some(({ most }) => Math.abs(most - (30 - limit)) < 1e-9));
    assert.ok(fit.report.residual.some(({ most }) => Math.abs(most - (30 - limit)) < 0.001));
  }
});

test("a measured border can admit a diagonal swing outside the original ellipse", () => {
  const q = turnAbout({ x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }, M.radians(100));
  const row = [q.x, q.y, q.z, q.w];
  const props = request(ball(110), {
    channel: { kind: "node", node: "hand", path: "rotation" },
    interpolation: "linear", times: [0, 1], values: [...row, ...row],
  });
  const fit = acceptStaged(AutoMovieKinematicsClipFitting.fit(props));
  assert.deepEqual(fit.report.residual, []);
  assert.ok(M.degrees(Q.angle(playClipFit(fit, props.rig)(0.5)("part-0").rotation, q)) < 0.001);
});

test("a spherical linear turn agrees at quarters even if its midpoint was exact", () => {
  const q = turnAbout(x, M.radians(160));
  for (const sign of [1, -1]) {
    const props = request(ball(90), {
      channel: { kind: "node", node: "root", path: "rotation" },
      interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, sign * q.x, 0, 0, sign * q.w],
    });
    const links = prepareClipLinks(props);
    assert.deepEqual(listClipSeconds({ ...props, tolerance: { ...props.tolerance, time: Number.MIN_VALUE } }, links, []),
      [{ time: 0, jumps: false }, { time: 1, jumps: false }]);
    const fit = acceptStaged(AutoMovieKinematicsClipFitting.fit(props));
    assert.ok(fit.report.keys > 2);
    const play = playClipFit(fit, props.rig);
    for (const second of [0.25, 0.75]) {
      const played = play(second)("base").rotation;
      assert.ok(M.degrees(Q.angle(played, turnAbout(x, M.radians(second * 160)))) <= props.tolerance.angle);
    }
  }
});

test("a mapped slide reports only the component its axes cannot reproduce", () => {
  const props = request({
    type: "axes",
    axes: [0.1, 1].map((most, i) => ({
      id: "x" + i, motion: "slide", direction: x, range: { least: -most, most }, rest: 0,
    })),
  }, {
    channel: { kind: "node", node: "hand", path: "translation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0.25],
  });
  const fit = acceptStaged(AutoMovieKinematicsClipFitting.fit(props));
  const tip = playClipFit(fit, props.rig)(1)("tip");
  assert.ok(Math.abs(tip.position.x - 1) < 1e-12);
  assert.equal(tip.position.z, 0);
  assert.deepEqual(fit.report.omitted, [{ node: "hand", path: "translation", reason: "slide", most: 0.25 }]);
});

test("a slide controlled by a later joint leaves only the unfilled distance to the free axis", () => {
  const motion = (count: number): IAutoMovieRigJointMotion => ({
    type: "axes",
    axes: Array.from({ length: count }, (_, i) => ({
      id: "x" + i, motion: "slide", direction: x, range: { least: -1, most: 1 }, rest: 0,
    })),
  });
  const props = request(motion(2), {
    channel: { kind: "node", node: "hand", path: "translation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0],
  });
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
    rig: {
      ...createChain([1, 1], (index) => motion(2 - index)),
      couplings: [{
        type: "table", id: "carry", leader: { of: "part-1" }, follower: { of: "part-0", axis: "x0" },
        rows: [{ leader: -1, follower: -1 }, { leader: 1, follower: 1 }],
      }],
    },
  }));
  const fit = acceptStaged(AutoMovieKinematicsClipFitting.fit({
    ...props, rig,
    map: { ...props.map, slides: [...props.map.slides, { from: "hand", to: "part-1", scale: 0.25 }] },
  }));
  const base = fit.statements.find((statement) => statement.type === "base");
  assert.ok(base?.type === "base");
  const last = base.keys.at(-1)!.values;
  assert.equal(last.length, 2);
  assert.equal(last.find(({ of }) => of === "part-1")!.value, 0.25);
  assert.equal(last.find(({ of, axis }) => of === "part-0" && axis === "x1")!.value, 0.75);
  assert.deepEqual(fit.report.omitted, []);
});

test("chains and stars retain parent order with one parent read per declaration", () => {
  for (const size of [32, 64])
    for (const chain of [true, false]) {
      let reads = 0;
      const links = Array.from({ length: size }, (_, i) => ({
        id: String(i), rest, get parent() { ++reads; return i === 0 ? null : String(chain ? i - 1 : 0); },
      }));
      const result = settleClipLinks(links, () => assert.fail("Valid tree"));
      assert.equal(reads, size);
      assert.deepEqual(result.map(({ id }) => id), links.map(({ id }) => id));
    }
});
