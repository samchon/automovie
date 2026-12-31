import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion } from "@automovie/geometry";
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
import { watchHost } from "../test/watchHost";
import type { IClipTouch } from "./IClipTouch";
import { boundClipTurns } from "./boundClipTurns";
import { checkClipClock } from "./checkClipClock";
import { compareClipSizes } from "./compareClipSizes";
import { guardClipTurns } from "./guardClipTurns";
import { keyClipPoses } from "./keyClipPoses";
import { listClipSeconds } from "./listClipSeconds";
import { prepareClipFrames } from "./prepareClipFrames";
import { prepareClipJoints } from "./prepareClipJoints";
import { prepareClipLinks } from "./prepareClipLinks";
import { prepareClipNeighbours } from "./prepareClipNeighbours";
import { prepareHoldSamples } from "./prepareHoldSamples";
import { readCarrierTravel } from "./readCarrierTravel";
import { readClipRange } from "./readClipRange";
import { readRigNumber } from "./readRigNumber";
import { reduceClipKeys } from "./reduceClipKeys";
import { sampleClip } from "./sampleClip";
import { settleClipLinks } from "./settleClipLinks";
import { solveJointAngles } from "./solveJointAngles";
import { sweepClipPose } from "./sweepClipPose";
import { turnAbout } from "./turnAbout";
import { turnClipJoint } from "./turnClipJoint";
import { writeClipStatements } from "./writeClipStatements";

const x = { x: 1, y: 0, z: 0 };
const axis = { x: 0, y: -1, z: 0 };
const freedom = { rest: 0, range: { least: -90, most: 90 } };
const rest = { translation: TRIAL_ORIGIN.position, rotation: AutoMovieGeometryQuaternion.identity(), scale: { x: 1, y: 1, z: 1 } };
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
      place: { in: { type: "world" }, root: TRIAL_ORIGIN, turn: AutoMovieGeometryQuaternion.identity() },
      pairs: [{ from: "hand", to: "part-0", align: "attitude" }],
      slides: motion.type === "axes" ? [{ from: "hand", to: "part-0", scale: 1 }] : [],
      chains: [], channels: [], ends: [], contacts: [], scale: 1, pace: 1,
    },
    tolerance: { distance: 0.001, angle: 0.001, time: 0.001 },
  };
}

test.each([16, 32])("turn refinement bounds one-sided winding rows over %i recorded attitudes", (count) => {
  const times = Array.from({ length: count }, (_, i) => i / (count - 1));
  const costs = [1, -1].map((sign) => {
    const range = sign > 0 ? { least: -10000, most: Infinity } : { least: -Infinity, most: 10000 };
    const props = request({
      type: "axes",
      axes: [x, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }].map((direction, i) => ({
        id: "axis-" + i, motion: "turn", direction, rest: 0, range: i ? null : range,
      })),
    }, {
      channel: { kind: "node", node: "hand", path: "rotation" }, interpolation: "linear", times,
      values: times.flatMap((_, i) => {
        const half = -sign * i * Math.PI / 360;
        return [AutoMovieGeometryMath.sin(half), 0, 0, AutoMovieGeometryMath.cos(half)];
      }),
    });
    assert.deepEqual(readClipRange(props.rig, 0, () => null), range);
    const work = watchHost(Map.prototype, "set", () =>
      AutoMovieKinematicsClipFitting.fit({ ...props, map: { ...props.map, slides: [] } }));
    const fit = acceptStaged(work.value);
    assert.ok(fit.report.keys >= 2);
    const rows = work.calls.filter(([, row]) => row && typeof row === "object" &&
      "angles" in row && "jumps" in row && "before" in row);
    const smooth = rows.filter(([, row]) => row && typeof row === "object" && "jumps" in row && row.jumps === 0);
    return { rows: rows.length, smooth: smooth.length };
  });
  assert.ok(costs.every(({ rows, smooth }) =>
    smooth >= 2 * count && rows <= 2 * smooth), JSON.stringify(costs));
});

test.each([16, 32])("key reduction visits the declared clock once for %i native velocities", (count) => {
  const times = Array.from({ length: count + 1 }, (_, i) => i / count);
  let reads = 0;
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "translation" }, interpolation: "cubicspline",
    times: new Proxy(times, {
      get(target, field, receiver) {
        if (typeof field === "string" && /^\d+$/u.test(field)) ++reads;
        return Reflect.get(target, field, receiver);
      },
    }),
    values: times.flatMap((u) => [2 * u, 0, 0, u * u, 0, 0, 2 * u, 0, 0]),
  });
  const travel = readCarrierTravel(props.map, prepareClipLinks(props), 1, false, 1, props.tolerance.distance);
  const setup = reads;
  assert.deepEqual([...travel.firm], []);
  for (const t of times) assert.deepEqual([...travel.read(t)], [2 * t, 0, 0]);
  assert.equal(reads, setup);
  // One copy including both endpoints and two domain checks.
  assert.ok(setup <= times.length + 2, String(setup));
  assert.equal(travel.read(0.25 / count)[0], 0.5 / count);
});

test.each([4, 16, 32])("key reduction leaves only the necessary corner beside %i held samples", (count) => {
  for (const reverse of [false, true]) {
    const value = (i: number) => Number(i !== (reverse ? count : 0));
    let visits = 0;
    const keys = reduceClipKeys([0, count], (a, b, i) => {
      ++visits;
      const u = (i - a) / (b - a);
      return 4 * Math.abs(value(a) + (value(b) - value(a)) * u * u * (3 - 2 * u) - value(i));
    });
    // With only the two mandatory keys the midpoint misses by 1/2.
    // The one added corner gives the exact cubic followed by a constant.
    assert.deepEqual(keys, [0, reverse ? count - 1 : 1, count]);
    assert.ok(visits <= 8 * count, String(visits));
  }
});

test.each([16, 32])("key reduction reads no discarded coordinate differences at %i poses", (count) => {
  const track: IAutoMovieTrack = {
    channel: { kind: "node", node: "hand", path: "weights" }, interpolation: "linear", times: [0, 1], values: [0, 1],
  };
  const props = request(ball(90), track);
  const empty = new Float64Array();
  const firm = Array.from({ length: count }, (_, i) => i);
  const frames = firm.map((i) => ({
    time: i / count, jumps: false, places: empty, turns: empty, mirrors: empty, numbers: Float64Array.of(i / count),
  }));
  const reads = [0, 0, 0];
  const poses = firm.map((i) => ({
    root: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
    values: new Proxy(Float64Array.of(i / count, i * i, i), {
      get(target, field) {
        if (typeof field === "string" && /^\d+$/u.test(field)) ++reads[Number(field)]!;
        return Reflect.get(target, field, target);
      },
    }),
  }));
  const sides = new Map(firm.map((i) => [i, new Map<number, -1 | 0 | 1>([[0, -1], [1, 1], [2, 0]])]));
  const channels = [{ node: "hand", path: "weights" as const, component: 0, factor: 1, offset: 0, to: "glow", error: 0.001 }];
  const result = keyClipPoses({ ...props, map: { ...props.map, channels } }, frames, poses,
    () => assert.fail("unexpected sweep"), () => assert.fail("unexpected sweep"), firm, sides,
    undefined, undefined, undefined, [{ track, component: 0, width: 1, error: 0.001 }],
    undefined, [], undefined, [0]);
  assert.deepEqual(result.kept, firm);
  for (const [i, rate] of result.rates.entries()) assert.deepEqual([...rate.values], [1, 2 * i * count, count]);
  // A sided derivative and a centered one each use two differences.
  assert.deepEqual(reads, [0, 4 * count, 4 * count]);
});

test.each([16, 32])("key reduction balances smooth misses and bounds skewed work at %i samples", (count) => {
  const accepted = new Set<number>();
  const firm = [0, 3, count - 1, count];
  assert.deepEqual(reduceClipKeys(firm, (a, b, i) => {
    assert.ok(a < i && i < b && !accepted.has(i));
    accepted.add(i);
    return 1;
  }), firm);
  assert.equal(accepted.size, count + 1 - firm.length);
  for (const left of [true, false]) {
    let visits = 0;
    const all = reduceClipKeys([0, count], (a, b, i) => {
      ++visits;
      return i === (left ? a + 1 : b - 1) ? 2 : 0;
    });
    assert.equal(all.length, count + 1);
    assert.ok(visits <= 4 * count, String(visits));
  }
  // The error of Hermite interpolation of t^4 is (t-a)^2 (b-t)^2.
  // Single-deletion irreducibility requires proving the (count / 8 - 1) unprobed equal-gap pairs
  // once each (1-probe center exit) in addition to the (count - 1) split and leaf probes.
  let calls = 0;
  const keys = reduceClipKeys([0, count], (a, b, i) => {
    ++calls;
    const left = i - a;
    const right = b - i;
    return left * left * (right * right) / 16;
  });
  assert.deepEqual(keys, Array.from({ length: count / 4 + 1 }, (_, i) => 4 * i));
  assert.equal(calls, count - 1 + (count / 8 - 1));
});

test.each([16, 32])("key reduction skips turn proofs after a decisive miss on %i pieces", (count) => {
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "translation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0],
  });
  const empty = new Float64Array();
  const frames = Array.from({ length: 2 * count + 1 }, (_, i) => ({
    time: i / (2 * count), jumps: false, places: empty, turns: empty, mirrors: empty, numbers: empty,
  }));
  const firm = Array.from({ length: count + 1 }, (_, i) => 2 * i);
  for (const offset of [1, 0]) {
    let checks = 0;
    const poses = frames.map((_, i) => ({
      root: Float64Array.of((i % 2) * offset, 0, 0, 0, 0, 0, 1), values: new Float64Array(3),
    }));
    const result = keyClipPoses(props, frames, poses,
      (i) => sweepClipPose(props.rig, poses[i]!), (pose) => sweepClipPose(props.rig, pose), firm,
      undefined, undefined, poses.map(() => new Float64Array(3)), () => { ++checks; return false; });
    assert.deepEqual(result.kept, frames.map((_, i) => i));
    assert.equal(result.distance, 0);
    assert.equal(checks, offset ? 0 : count);
  }
});

test.each([16, 32])("key reduction prepares both endpoint turns once for %i interior readings", (count) => {
  const props = request(ball(90), {
    channel: { kind: "node", node: "hand", path: "rotation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0, 0, 1],
  });
  const empty = new Float64Array();
  const frames = Array.from({ length: count + 2 }, (_, i) => ({
    time: i / (count + 1), jumps: false, places: empty, turns: empty, mirrors: empty, numbers: empty,
  }));
  let reads = 0;
  const poses = frames.map((_, i) => {
    const root = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
    return { get root() { if (i === 0 || i === count + 1) ++reads; return root; }, values: new Float64Array(3) };
  });
  const reduce = (firm: number[]) => {
    reads = 0;
    const result = keyClipPoses(props, frames, poses,
      (i) => sweepClipPose(props.rig, poses[i]!), (pose) => sweepClipPose(props.rig, pose), firm);
    assert.deepEqual(result.kept, firm);
    assert.equal(result.distance, 0);
    assert.equal(result.angle, 0);
    return reads;
  };
  const baseline = reduce(frames.map((_, i) => i));
  const actual = reduce([0, count + 1]);
  assert.ok(actual > baseline && actual <= baseline + 4, JSON.stringify({ baseline, actual }));
});

test.each([16, 32])("coordinate naming shares a single interpolation bracket for %i rows", (count) => {
  const { rig } = request(ball(90), {
    channel: { kind: "node", node: "hand", path: "rotation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0, 0, 1],
  });
  let reads = 0;
  const rows = new Proxy(Float64Array.from(Array.from({ length: count }, (_, i) => [i, i ? -i : 0, i + 4]).flat()), {
    get(target, key) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key, target);
    },
  });
  const coordinates = [...rig.coordinates];
  coordinates[0] = { ...coordinates[0]!, least: -20, most: 22, by: { rows, coordinate: 1 } };
  const range = (v: number | null) => readClipRange({ ...rig, coordinates }, 0, () => v);
  assert.deepEqual(range(null), { least: -20, most: 22 });
  assert.equal(reads, 0);
  const work = [];
  for (const t of [-1, 0, 4, 6.25, count - 1, count]) {
    reads = 0;
    const x = Math.min(count - 1, Math.max(0, t));
    assert.deepEqual(range(t), { least: Math.max(-20, x ? -x : 0), most: Math.min(22, x + 4) });
    work.push(reads);
  }
  assert.ok(work.every((n) => n <= Math.log2(count) + 7), JSON.stringify(work));
});

test.each([16, 32])("turn refinement shares the first control levels across %i cubic restrictions", (count) => {
  const empty = new Float64Array();
  const identity = AutoMovieGeometryQuaternion.identity();
  const frame = { time: 0, jumps: false, places: empty, turns: empty, mirrors: empty, numbers: empty };
  const fits = boundClipTurns([], identity, frame, 1, identity);
  let reads = 0;
  const watched = { get x() { ++reads; return 0; }, y: 0, z: 0, w: 1 };
  const still = { x: 0, y: 0, z: 0 };
  assert.equal(fits(watched, identity, still, still, 1, 0, 1, 0.01), true);
  reads = 0;
  for (let i = 0; i < count; ++i)
    assert.equal(fits(watched, identity, still, still, 1, i / count, (i + 1) / count, 0.01), true);
  assert.ok(reads > 0 && reads <= 2 * count, String(reads));
});

test.each([16, 32])("key reduction reads each of %i source clocks once through a cut", (count) => {
  let reads = 0;
  const empty = new Float64Array();
  const frames = Array.from({ length: count }, (_, i) => ({
    get time() { ++reads; return i + (i % 2 ? 1 / 4096 : 0); },
    jumps: i === 3, places: empty, turns: empty, mirrors: empty, numbers: empty,
  }));
  const poses = frames.map(() => ({ root: Float64Array.of(0, 0, 0, 0, 0, 0, 1), values: empty }));
  const rates = frames.map(() => ({ travel: new Float64Array(3), turning: new Float64Array(3), values: empty }));
  const keys = { poses, rates, kept: frames.map((_, i) => i), angle: 0, distance: 0 };
  const tolerance = { distance: 0.001, time: 0.001, angle: 0.1 };
  const exact = checkClipClock(frames, keys, 0, 1, tolerance, []);
  const shifted = checkClipClock(frames, keys, AutoMovieGeometryMath.pow(2, 42), 1, tolerance, []);
  assert.deepEqual(exact, { drift: 0, unresolved: false, inserts: new Map() });
  assert.deepEqual(shifted, { drift: 1 / 4096, unresolved: true, inserts: new Map() });
  assert.equal(reads, 2 * count);
});

test.each([16, 32])("turn refinement prepares the same playback controls once for %i restrictions", (count) => {
  const empty = new Float64Array();
  const identity = AutoMovieGeometryQuaternion.identity();
  const frame = { time: 0, jumps: false, places: empty, turns: empty, mirrors: empty, numbers: empty };
  const fits = boundClipTurns([], identity, frame, 1, identity);
  let reads = 0;
  const speed = { get x() { ++reads; return 0; }, y: 0, z: 0 };
  for (let i = 0; i < count; ++i)
    assert.equal(fits(identity, identity, speed, speed, 1, i / count, (i + 1) / count, 0.01), true);
  assert.equal(fits(identity, identity, x, speed, 1, 0, 1, 0.01), false);
  assert.equal(reads, 3);
});

test.each([16, 32])("coordinate naming resolves a rest length only once across %i requests", (count) => {
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
    rig: createChain(Array.from({ length: count }, () => 1)),
  }));
  let reads = 0;
  const watched = { ...rig, links: rig.links.map((link) => ({
    ...link, get id() { ++reads; return link.id; },
  })) };
  const cache = {};
  for (let i = 0; i < count; ++i)
    assert.equal(readRigNumber(watched, "chain", {
      type: "length", from: { type: "body", body: "chain" },
      to: { type: "body", body: "chain", frame: "tip" }, share: 1,
    }, cache), count);
  assert.ok(reads > 0 && reads <= count + 1, String(reads));
});

test.each([16, 32])("coordinate naming indexes %i playback channels before reading a site", (count) => {
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "translation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0],
  });
  const fit = acceptStaged(AutoMovieKinematicsClipFitting.fit(props));
  const ids = Array.from({ length: count }, (_, i) => "level-" + i);
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    ...createChain([1], () => ball(90)),
    channels: ids.map((id) => ({ id, unit: "1", range: null, rest: 0 })),
  } }));
  let reads = 0;
  const statements = fit.statements.map((statement) => statement.type !== "base" ? statement : {
    ...statement, keys: statement.keys.map((key) => ({
      ...key, values: ids.map((id, i) => ({ get of() { ++reads; return id; }, value: i, rate: 0 })),
    })),
  });
  const play = playClipFit({ ...fit, statements }, rig);
  assert.deepEqual(play(0.5)("tip").position, { x: 0.5, y: -1, z: 0 });
  assert.ok(reads > 0 && reads <= 4 * count, String(reads));
});

test.each([16, 32])("fitted base and start leave %i unrelated links and sites unplaced", (count) => {
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "translation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0],
  });
  const chain = createChain(Array.from({ length: count }, () => 1));
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    ...chain, sites: Array.from({ length: count }, (_, i) => ({ ...chain.sites![0]!, id: i ? "tip-" + i : "tip" })),
  } }));
  const map = { ...props.map, pairs: [] };
  const plain = AutoMovieKinematicsClipFitting.fit({ ...props, map, rig });
  let sites = 0;
  let joints = 0;
  let masses = 0;
  const watched = { ...rig, rig: { ...rig.rig,
    sites: rig.rig.sites!.map((site) => ({ ...site, get on() { ++sites; return site.on; } })),
    joints: rig.rig.joints!.map((joint) => ({ ...joint, get frame() { ++joints; return joint.frame; } })),
    links: rig.rig.links.map((link) => ({ ...link, get mass() { ++masses; return link.mass; } })),
  } };
  const answer = AutoMovieKinematicsClipFitting.fit({ ...props, map, rig: watched });
  assert.deepEqual(answer, plain);
  assert.deepEqual({ sites, joints, masses }, { sites: 0, joints: 0, masses: 0 });
  const positive = acceptStaged(AutoMovieKinematicsClipFitting.fit({ ...props, rig: watched }));
  assert.ok(joints > 0);
  assert.equal(masses, 0);
  assert.equal(playClipFit(positive, rig)(0.5)("part-0").position.x, 0.5);
});

test.each([16, 32])("sample refinement reads each source once on %i incoming sides", (count) => {
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "translation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0],
  });
  const slide = props.clip.tracks[0]!;
  const jump: IAutoMovieTrack = {
    channel: { kind: "node", node: "hand", path: "translation" },
    interpolation: "step", times: [0, 0.5, 1], values: [0, 0, 0, 0, 1, 0, 0, 2, 0],
  };
  const clip = { ...props.clip, tracks: [slide, jump] };
  const links = prepareClipLinks({ ...props, clip });
  const readers: NonNullable<Parameters<typeof prepareClipFrames>[3]> = new Map();
  const reference = prepareClipFrames(clip, links, []);
  prepareClipFrames(clip, links, [], readers);
  const clocks: number[][] = [[], []];
  clip.tracks.forEach((track, i) => {
    const read = readers.get(track)!;
    readers.set(track, (time) => {
      clocks[i]!.push(time);
      return read(time);
    });
  });
  const sample = prepareClipFrames(clip, links, [], readers);
  for (let i = 0; i < count; ++i) {
    const at = i % 2 ? 0.5 : 1;
    const left = sample(at, true, at - 0.25);
    assert.deepEqual(left, reference(at, true, at - 0.25));
    assert.equal(left.places[0], at);
    assert.equal(left.places[4], at === 1 ? 1 : 0);
    assert.equal(sample(at, false).places[4], at === 1 ? 2 : 1);
  }
  assert.deepEqual(clocks.map((row) => row.length), [2 * count, 2 * count]);
});

test.each([16, 32])("sample refinement skips size indexes with one match among %i links", (count) => {
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "translation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0],
  });
  const head = prepareClipLinks(props)[0]!;
  let visits = 0;
  const links = Array.from({ length: count }, (_, i) => ({
    ...head, get id() { ++visits; return i === 1 ? "hand" : "node-" + i; },
  }));
  const places = new Float64Array(count * 3);
  places[3] = 2;
  const rested = new Float64Array(14);
  rested[7] = 6;
  for (const pairs of [[], props.map.pairs])
    assert.equal(compareClipSizes({ ...props.map, pairs }, props.rig, links, { places }, rested), 1);
  const pairs = [...props.map.pairs, { from: "node-0", to: "base", align: "attitude" as const }];
  assert.equal(compareClipSizes({ ...props.map, pairs }, props.rig, links, { places }, rested), 3);
  assert.equal(visits, count);
});

test.each([16, 32])("sample refinement bounds an almost singular turn repeated in %i pieces", (count) => {
  const times = Array.from({ length: count + 1 }, (_, i) => i / count);
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "rotation" },
    interpolation: "cubicspline", times,
    values: times.flatMap((_, i) => {
      const sign = i % 2 ? -1 : 1;
      return [0, 0, 0, 2 * count * sign, 0, 0, 1e-12, sign, 0, 0, 0, -2 * count * sign];
    }),
  });
  const links = prepareClipLinks(props);
  const read = prepareClipFrames(props.clip, links, []);
  let visits = 0;
  let exhausted = 0;
  const frames = sampleClip((t, jumps) => {
    ++visits;
    return read(t, jumps);
  }, links, [], listClipSeconds(props, links, []), props.tolerance, () => { ++exhausted; });
  assert.equal(exhausted, 1);
  assert.ok(frames.some(({ turns }) => Math.abs(turns[2]!) > 0.99));
  assert.ok(visits <= 3 * (4096 + 2 * count) + 1, String(visits));
});

test.each([16, 32])("chains and stars need no descendant lookup for %i single attitude pairs", (count) => {
  const props = request(ball(90), {
    channel: { kind: "node", node: "root", path: "translation" },
    interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, 0, 0],
  });
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
    rig: createChain(Array.from({ length: count }, () => 1)),
  }));
  let visits = 0;
  const watched = { ...rig, links: rig.links.map((link) => ({
    ...link, get last() { ++visits; return link.last; },
  })) };
  const links = rig.links.map(({ id }, i) => ({ id, parent: i ? rig.links[i - 1]!.id : null, rest }));
  const pairs = links.slice(1).map(({ id }) => ({ from: id, to: id, align: "attitude" as const }));
  const mapped = { ...props, rig: watched, links, map: { ...props.map, pairs } };
  const source = prepareClipLinks(mapped);
  const compared = prepareClipFrames(props.clip, source, [])(0, false);
  const body = sweepClipPose(rig, {
    root: Float64Array.of(0, 0, 0, 0, 0, 0, 1), values: new Float64Array(rig.coordinates.length),
  });
  const { joints, findings } = prepareClipJoints(mapped, source, compared, body);
  assert.deepEqual(findings, []);
  assert.equal(joints.length, count + 1);
  assert.ok(joints.every(({ link, sources, share }) => sources[1] === link && share === 1));
  assert.equal(visits, 0);
});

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
  const answer = keyClipPoses(props, frames, poses, () => empty, () => empty, firm, sides, keys);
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
  const result = guardClipTurns(frames, read, { link: 0, share: 1, sources: [0, 0], rest: AutoMovieGeometryQuaternion.identity() },
    links, read(0, false), AutoMovieGeometryQuaternion.identity(), false, 0.2);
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
    const q = turnAbout(around, AutoMovieGeometryMath.radians(30));
    const row = [q.x, q.y, q.z, q.w];
    const props = request(ball(10), {
      channel: { kind: "node", node: "hand", path: "rotation" },
      interpolation: "linear", times: [0, 1], values: [...row, ...row],
    });
    const fit = acceptStaged(AutoMovieKinematicsClipFitting.fit(props));
    const wanted = turnAbout(around, AutoMovieGeometryMath.radians(limit));
    const play = playClipFit(fit, props.rig);
    for (const second of [0, 0.5, 1])
      assert.ok(AutoMovieGeometryMath.degrees(AutoMovieGeometryQuaternion.angle(play(second)("part-0").rotation, wanted)) < 0.001);
    assert.ok(fit.start.values?.some(({ value }) => Math.abs(Number(value) - limit) < 1e-9));
    assert.ok(fit.report.clipped.some(({ most }) => Math.abs(most - (30 - limit)) < 1e-9));
    assert.ok(fit.report.residual.some(({ most }) => Math.abs(most - (30 - limit)) < 0.001));
  }
});

test("a measured border can admit a diagonal swing outside the original ellipse", () => {
  const q = turnAbout({ x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }, AutoMovieGeometryMath.radians(100));
  const row = [q.x, q.y, q.z, q.w];
  const props = request(ball(110), {
    channel: { kind: "node", node: "hand", path: "rotation" },
    interpolation: "linear", times: [0, 1], values: [...row, ...row],
  });
  const fit = acceptStaged(AutoMovieKinematicsClipFitting.fit(props));
  assert.deepEqual(fit.report.residual, []);
  assert.ok(AutoMovieGeometryMath.degrees(AutoMovieGeometryQuaternion.angle(playClipFit(fit, props.rig)(0.5)("part-0").rotation, q)) < 0.001);
});

test("a spherical linear turn preserves axial roll at an unmoving tip and a small swing", () => {
  for (const [around, degrees] of [[axis, 112], [x, 0.01]] as const) {
    const q = turnAbout(around, AutoMovieGeometryMath.radians(degrees));
    const props = request(ball(90), {
      channel: { kind: "node", node: "root", path: "rotation" },
      interpolation: "linear", times: [0, 1], values: [0, 0, 0, 1, q.x, q.y, q.z, q.w],
    });
    const fit = acceptStaged(AutoMovieKinematicsClipFitting.fit(props));
    const read = playClipFit(fit, props.rig);
    for (const t of [1, 0, 0.75, 0.125, 0.5, 0.125]) {
      const turn = AutoMovieGeometryMath.radians(degrees * t);
      const pose = read(t);
      const tip = pose("tip").position;
      const link = pose("part-0").rotation;
      const expected = turnAbout(around, turn);
      assert.ok(AutoMovieGeometryMath.degrees(AutoMovieGeometryQuaternion.angle(link, expected)) <= props.tolerance.angle);
      const swing = around === x ? turn : 0;
      assert.ok(AutoMovieGeometryMath.hypot(tip.x, tip.y + AutoMovieGeometryMath.cos(swing), tip.z + AutoMovieGeometryMath.sin(swing)) <= AutoMovieGeometryMath.radians(props.tolerance.angle));
    }
  }
});

test("a measured border leaves the antiparallel twist to the previous branch", () => {
  const motion = {
    link: 1, frame: TRIAL_ORIGIN, ball: true, slides: [],
    turns: [x, { x: 0, y: 0, z: 1 }, axis].map((direction, coordinate) => ({
      axis: direction, coordinate, spare: false,
    })),
  };
  const reversed = { x: 1, y: 0, z: 0, w: 0 };
  for (const twist of [-150, 25, 210]) {
    const [solution] = solveJointAngles(motion, reversed, [false, false, false], [0, 0, twist]);
    assert.deepEqual(solution!.open, [false, false, true]);
    assert.equal(solution!.angles[2], twist);
    assert.ok(AutoMovieGeometryQuaternion.angle(turnClipJoint(motion, solution!.angles), reversed) < 1e-7);
  }
});

test("a spherical linear turn agrees at quarters even if its midpoint was exact", () => {
  const q = turnAbout(x, AutoMovieGeometryMath.radians(160));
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
      assert.ok(AutoMovieGeometryMath.degrees(AutoMovieGeometryQuaternion.angle(played, turnAbout(x, AutoMovieGeometryMath.radians(second * 160)))) <= props.tolerance.angle);
    }
  }
});

test.each([16, 32])("a mapped slide keeps its slope across %i long affine pieces", (count) => {
  const times = Array.from({ length: count + 1 }, (_, i) => i * 1e170);
  const duration = times.at(-1)!;
  const props = request({
    type: "axes", axes: [{ id: "slide", motion: "slide", direction: x, range: { least: -2, most: 2 }, rest: 0 }],
  }, {
    channel: { kind: "node", node: "hand", path: "translation" },
    interpolation: "linear", times, values: times.flatMap((_, i) => [i / count, 0, 0]),
  });
  const fit = acceptStaged(AutoMovieKinematicsClipFitting.fit({ ...props, clip: { ...props.clip, duration } }));
  const base = fit.statements.find((statement) => statement.type === "base");
  assert.ok(base?.type === "base");
  for (const { values } of base.keys) {
    const rate = values.find(({ of }) => of === "part-0")?.rate;
    assert.ok(typeof rate === "number" && Math.abs(rate * duration - 1) < 1e-12, String(rate));
  }
  assert.equal(base.keys.length, 2);
  // A later per-axis entry must never override the earlier whole-joint value.
  let ignored = 0;
  const statements = fit.statements.map((statement) => statement.type !== "base" ? statement : {
    ...statement, keys: statement.keys.map((key) => ({
      ...key, values: [...key.values, { of: "part-0", axis: "slide", get value() { ++ignored; return -1; }, rate: 0 }],
    })),
  });
  const play = playClipFit({ ...fit, statements }, props.rig);
  for (let i = 2 * count; i >= 0; --i) {
    const u = i / (2 * count);
    assert.ok(Math.abs(play(u * duration)("tip").position.x - u) <= props.tolerance.distance);
  }
  assert.equal(ignored, 0);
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

/**
 * An arm of 1 m and 2 m in the plane of x and y. The channel `drive` turns the outer joint,
 * and that one turns the inner joint, which stands before it. `plain` leads no joint.
 */
function driven(track: IAutoMovieTrack, ...others: readonly IAutoMovieTrack[]): AutoMovieKinematicsClipFitting.IProps {
  const props = request(ball(90), track);
  const range = { least: -2, most: 2 };
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    ...createChain([1, 2], () => ({
      type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 0, y: 0, z: 1 }, ...freedom }],
    })),
    channels: ["drive", "plain", "echo"].map((id) => ({ id, unit: "1", range, rest: 0 })),
    couplings: [{
      type: "table", id: "inner", leader: { of: "part-1" }, follower: { of: "part-0" },
      rows: [{ leader: -90, follower: 45 }, { leader: 0, follower: 0 }, { leader: 20, follower: -5 }, { leader: 90, follower: -40 }],
    }, {
      type: "table", id: "outer", leader: { of: "drive" }, follower: { of: "part-1" },
      rows: [{ leader: -2, follower: -20 }, { leader: 0, follower: 0 }, { leader: 0.5, follower: 30 }, { leader: 2, follower: 45 }],
    }, {
      type: "table", id: "shade", leader: { of: "plain" }, follower: { of: "echo" },
      rows: [{ leader: -2, follower: -1 }, { leader: 2, follower: 1 }],
    }],
  } }));
  const tracks = [track, ...others];
  return {
    ...props, rig, clip: { ...props.clip, duration: track.times.at(-1)!, tracks },
    map: {
      ...props.map, pairs: [], channels: tracks.map(({ channel }) => {
        assert.ok(channel.kind === "node");
        return { node: channel.node, path: "weights", component: 0, to: channel.node, factor: 1, offset: 0, error: 2 };
      }),
    },
    // So wide that no error of the body or of a channel keeps a key.
    tolerance: { distance: 100, angle: 180, time: 0.001 },
  };
}

/** Each key of a channel has the rate before it, its value and the rate behind it. */
const weights = (node: string, times: number[], values: number[]): IAutoMovieTrack => ({
  channel: { kind: "node", node, path: "weights" }, interpolation: "cubicspline", times, values,
});

test("key reduction keeps the key of a channel that leads a joint and drops one that leads none", () => {
  const props = driven(
    weights("drive", [0, 2, 6], [0, 0, 0, 0.25, 1, 0.25, -0.5, 0, -0.5]),
    weights("plain", [0, 3, 6], [0, 0, 0, 0, 1, 0, 0, 0, 0]),
  );
  const fit = acceptStaged(AutoMovieKinematicsClipFitting.fit(props));
  const base = fit.statements.find((statement) => statement.type === "base");
  assert.ok(base?.type === "base");
  // The recorded cubics of the leader themselves, so its followers miss nothing between the keys.
  assert.deepEqual(base.keys.map(({ at, values }) => {
    const drive = values.find(({ of }) => of === "drive");
    return [at.type === "instant" ? at.offset : null, drive?.value, drive?.rate];
  }), [[0, 0, 0], [2, 1, 0.25], [6, 0, -0.5]]);
});

test("a standing hold follows a channel through two joints although all joints stand still at both keys", () => {
  const track = weights("drive", [0, 2], [0, 0, 1, -3, 0, 0]);
  const props = driven(track);
  const empty = new Float64Array();
  const frames = [0, 2].map((time) => ({
    time, jumps: false, places: empty, turns: empty, mirrors: empty, numbers: Float64Array.of(0),
  }));
  const poses = frames.map(() => ({
    root: Float64Array.of(0, 0, 0, 0, 0, 0, 1), values: new Float64Array(props.rig.coordinates.length),
  }));
  const keys = keyClipPoses(props, frames, poses, () => assert.fail("unexpected sweep"), () => assert.fail("unexpected sweep"),
    [0, 1], undefined, undefined, undefined, undefined, [{ track, component: 0, width: 1, error: 2 }]);
  const during = { start: 0, end: 2 };
  const touch: IClipTouch = {
    entry: {
      id: "rests", a: { type: "world" }, meet: "frames", chain: "chain", carrier: "root",
      point: { link: "root", at: TRIAL_ORIGIN }, support: { link: null, at: TRIAL_ORIGIN },
      stands: TRIAL_ORIGIN, when: { type: "stated", spans: [during] },
    },
    point: { link: 0, at: TRIAL_ORIGIN }, support: { link: -1, at: TRIAL_ORIGIN },
    site: "tip", link: 2, frame: { ...TRIAL_ORIGIN, position: { x: 0, y: -2, z: 0 } }, ratio: 1,
  };
  const sample = prepareHoldSamples(props, [], [touch], frames, keys, 1, undefined,
    readCarrierTravel(props.map, prepareClipLinks(props), 2, false, 1, props.tolerance.distance));
  const still = { ...TRIAL_ORIGIN, position: { x: 0, y: -3, z: 0 } };
  const seen: (readonly [x: number, y: number, z: number, seconds: number])[] = [];
  sample(0, 0, still, still, ({ position: { x, y, z } }, seconds) => { seen.push([x, y, z, seconds]); });

  // With rates of 1 and -3 over 2 s the channel has 2u(1-u)(1+2u). That is 9/16, 1 and 15/16 at
  // the quarters. The outer table gives 30 + 10(d - 1/2) degrees and the inner one -5 - (b - 20)/2.
  const tip = (inner: number, outer: number): readonly [number, number] => {
    const a = AutoMovieGeometryMath.radians(inner);
    const b = AutoMovieGeometryMath.radians(inner + outer);
    return [AutoMovieGeometryMath.sin(a) + 2 * AutoMovieGeometryMath.sin(b), -AutoMovieGeometryMath.cos(a) - 2 * AutoMovieGeometryMath.cos(b)];
  };
  const expected = [
    [...tip(-10.3125, 30.625), 0, 0], [...tip(-12.1875, 34.375), 0, 0],
    [0, -3, 0, 1 / 3], [...tip(-12.5, 35), 0, 4 / 3], [0, -3, 0, 1 / 3],
  ];
  assert.equal(seen.length, expected.length, JSON.stringify(seen));
  for (const [i, row] of expected.entries())
    for (const [k, value] of row.entries())
      assert.ok(Math.abs(seen[i]![k]! - value) < 1e-12, JSON.stringify({ i, k, value, seen: seen[i] }));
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
