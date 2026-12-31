import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDirections, IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { createChain } from "../test/clip-fitting/createChain";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { watchHost } from "../test/watchHost";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipTouch } from "./IClipTouch";
import { fitContactPlaces } from "./fitContactPlaces";
import { groupClipSpans } from "./groupClipSpans";
import { joinClipPoses } from "./joinClipPoses";
import { measureClipArrival } from "./measureClipArrival";
import { orderClipLeaders } from "./orderClipLeaders";
import { prepareHoldSamples } from "./prepareHoldSamples";
import { prepareStandingHold } from "./prepareStandingHold";
import { sweepClipPose } from "./sweepClipPose";

const during = { start: 0, end: 1 };
const touch: IClipTouch = {
  entry: {
    id: "rests", a: { type: "world" }, meet: "frames", chain: "foot", carrier: "leg",
    point: { link: "foot", at: TRIAL_ORIGIN }, support: { link: null, at: TRIAL_ORIGIN },
    stands: TRIAL_ORIGIN, when: { type: "stated", spans: [during] },
  },
  point: { link: 0, at: TRIAL_ORIGIN }, support: { link: -1, at: TRIAL_ORIGIN },
  site: "sole", link: 0, frame: TRIAL_ORIGIN, ratio: 1,
};

test.each([16, 32])("standing hold readers integrate a %i metre cubic without a radial grid", (height) => {
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: createChain([1]) }));
  const frames = [0, 1].map((time) => ({
    time, jumps: false, numbers: new Float64Array(), places: new Float64Array(),
    turns: new Float64Array(), mirrors: new Float64Array(),
  }));
  const poses = frames.map(() => ({
    root: Float64Array.of(0, 0, 0, 0, 0, 0, 1), values: new Float64Array(3),
  }));
  const rates = [1, -1].map((sign) => ({
    travel: Float64Array.of(4 * height * sign, 0, 0), turning: new Float64Array(3), values: new Float64Array(3),
  }));
  let unresolved = 0;
  const sample = prepareHoldSamples({
    clip: { id: "cubic", name: null, duration: 1, loop: "none", tracks: [] },
    rig, links: [], body: "foot", from: { type: "instant", id: "start" },
    map: { place: { in: { type: "world" }, turn: TRIAL_ORIGIN.rotation, root: TRIAL_ORIGIN },
      pairs: [], contacts: [], slides: [], chains: [], channels: [], ends: [], scale: 1, pace: 1 },
    tolerance: { distance: 0.001, angle: 0.2, time: 0.001 },
  }, [], [touch], frames, { poses, rates, kept: [0, 1], distance: 0, angle: 0 }, 1,
  () => { ++unresolved; }, {
    read: (t) => rates[t]!.travel, firm: new Set<number>(), incoming: new Map<number, Float64Array>(), unresolved: false,
  });
  const samples: number[] = [];
  sample(0, 0, TRIAL_ORIGIN, TRIAL_ORIGIN, (p) => { samples.push(p.position.x); });
  const [answer] = fitContactPlaces([touch], [{ contact: 0, during }], frames, () => TRIAL_ORIGIN, [{}], sample);
  assert.ok(Math.abs(answer!.place.x - 2 * height / 3) < 1e-12);
  assert.equal(answer!.slide, answer!.place.x);
  assert.equal(unresolved, 0);
  assert.equal(samples.length, 3);
  assert.deepEqual(samples, [0, height, 0]);

  // With w = 2t - 1, the squared distance to the mean (1/2, 0)
  // is w²/4 + 9w²(1-w²)². Its maximum is between coordinate extrema.
  for (const { travel } of rates) travel.set([1, 0, -12]);
  const [curve] = fitContactPlaces([touch], [{ contact: 0, during }], frames,
    (_, i) => ({ ...TRIAL_ORIGIN, position: { x: i, y: 0, z: 0 } }), [{}], sample);
  const y = (36 - Math.sqrt(297)) / 54;
  const peak = Math.sqrt(y / 4 + 9 * y * (1 - y) * (1 - y));
  assert.ok(Math.abs(curve!.slide - peak) <= 0.001, String(curve!.slide));
  assert.equal(unresolved, 0);

  const free: IAutoMovieDirections = { z: { type: "open" } };
  const both: IAutoMovieDirections = { ...free, x: { type: "open" } };
  const other: IAutoMovieDirections = { x: { type: "open" } };
  let extra = 0;
  let radial = 0;
  const counted: typeof sample = (...args) => {
    const emit = args[4];
    args[4] = (pose, seconds, radius) => {
      if (seconds === 0) ++extra;
      if (radius) ++radial;
      emit(pose, seconds, radius);
    };
    sample(...args);
  };
  const fitEvery = (holds: IAutoMovieDirections[]) => fitContactPlaces(
    holds.map(() => touch), holds.map((_, contact) => ({ contact, during })), frames,
    (_, i) => ({ ...TRIAL_ORIGIN, position: { x: i, y: 0, z: 0 } }), holds, counted,
  );
  for (let i = 0; i < height; ++i) {
    const [onlyX, neither] = fitEvery([free, both]);
    assert.ok(Math.abs(onlyX!.slide - 0.5) < 1e-12);
    assert.equal(neither!.slide, 0);
    assert.deepEqual(onlyX!.place, curve!.place);
  }
  const ignored = [extra, radial];
  extra = radial = 0;
  const [along, across, joint] = fitEvery([free, other, {}]);
  assert.ok(Math.abs(along!.slide - 0.5) < 1e-12);
  assert.ok(Math.abs(across!.slide - 2 / Math.sqrt(3)) < 1e-12);
  assert.ok(Math.abs(joint!.slide - peak) <= 0.001);
  assert.deepEqual([extra, radial], [2, 1]);
  // About the origin x=t, z=1-t^2 has a minimum inside the piece.
  const radiusAt = (z0: number, z1: number, x: number, z: number, known: number) => {
    let measured = known;
    sample(0, 0, { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: z0 } },
      { ...TRIAL_ORIGIN, position: { x: 1, y: 0, z: z1 } }, (_, __, radius) => {
        if (radius) measured = radius({ x, y: 0, z }, known);
      });
    return measured;
  };
  rates[0]!.travel.set([1, 0, 0]);
  rates[1]!.travel.set([1, 0, -2]);
  assert.equal(radiusAt(1, 0, 0, 0, 1), 1);
  // At (1/2, -1), x=t, z=t-t^3 peaks after z reaches its maximum.
  // Bisect the derivative of the squared distance on that last interval.
  rates[0]!.travel.set([1, 0, 1]);
  let lo = 1 / Math.sqrt(3);
  let hi = 1;
  for (let step = 0; step < 50; ++step) {
    const t = (lo + hi) / 2;
    if (t - 0.5 + (1 + t - AutoMovieGeometryMath.pow(t, 3)) * (1 - 3 * t * t) > 0) lo = t;
    else hi = t;
  }
  const dx = lo - 0.5;
  const dz = 1 + lo - AutoMovieGeometryMath.pow(lo, 3);
  const farthest = Math.sqrt(dx * dx + dz * dz);
  const actual = radiusAt(0, 0, 0.5, -1, Math.sqrt(1.25));
  assert.ok(Math.abs(actual - farthest) <= 0.001);
  assert.equal(unresolved, 0);
  assert.deepEqual(ignored, [0, 0]);
});

test("standing hold readers bound a rotating tip and report an exhausted subdivision", () => {
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: createChain([1], () => ({
    type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 },
      rest: 0, range: { least: -180, most: 180 } }],
  })) }));
  const empty = new Float64Array();
  const frames = [0, 1].map((time) => ({
    time, jumps: false, numbers: empty, places: empty, turns: empty, mirrors: empty,
  }));
  const poses = frames.map(({ time }) => ({
    root: Float64Array.of(0, 0, 0, 0, 0, 0, 1), values: Float64Array.of(90 * time),
  }));
  const rates = frames.map(() => ({
    travel: new Float64Array(3), turning: new Float64Array(3), values: Float64Array.of(90),
  }));
  const start = { ...TRIAL_ORIGIN, position: { x: 1, y: 0, z: 0 } };
  const finish = { position: { x: 0, y: 0, z: -1 }, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } };
  const sites = [{ ...touch, link: 1, frame: start }];
  const fit = (distance: number) => {
    const open = new Set<number>();
    const sample = prepareHoldSamples({
      clip: { id: "arc", name: null, duration: 1, loop: "none", tracks: [] },
      rig, links: [], body: "arm", from: { type: "instant", id: "start" },
      map: { place: { in: { type: "world" }, turn: TRIAL_ORIGIN.rotation, root: TRIAL_ORIGIN },
        pairs: [], contacts: [], slides: [], chains: [], channels: [], ends: [], scale: 1, pace: 1 },
      tolerance: { distance, angle: 0.2, time: 0.001 },
    }, [], sites, frames, { poses, rates, kept: [0, 1], distance: 0, angle: 0 }, 1, (contact) => open.add(contact));
    const [held] = fitContactPlaces(sites, [{ contact: 0, during }], frames, (_, i) => i ? finish : start, [{}], sample);
    return { held: held!, open: [...open] };
  };
  const { held, open } = fit(0.001);
  assert.deepEqual(open, []);
  // The centroid of a unit quarter circle is (2/π, -2/π). The two endpoints are farthest from it.
  const mean = 2 / Math.PI;
  assert.ok(Math.abs(held.place.x - mean) <= 0.001);
  assert.ok(Math.abs(held.place.z + mean) <= 0.001);
  assert.ok(Math.abs(held.slide - AutoMovieGeometryMath.hypot(1 - mean, mean)) <= 0.001);
  assert.equal(held.lift, 0);
  assert.deepEqual(fit(1e-9).open, [0]);
});

test("standing hold readers sweep the contacted chain once per fraction across sites", () => {
  const counts = [16, 32].map((count) => {
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: createChain(Array.from({ length: count }, () => 1)) }));
    let target = 0;
    let tail = 0;
    const links = new Proxy(rig.links, {
      get(rows, key, receiver) {
        if (key === "1") ++target;
        if (typeof key === "string" && /^\d+$/u.test(key) && Number(key) > 1) ++tail;
        return Reflect.get(rows, key, receiver);
      },
    });
    let sweeps = 0;
    const joints = new Proxy(rig.rig.joints!, {
      get(rows, key, receiver) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++sweeps;
        return Reflect.get(rows, key, receiver);
      },
    });
    const empty = new Float64Array();
    const frames = [0, 1].map((time) => ({
      time, jumps: false, places: empty, turns: empty, mirrors: empty, numbers: empty,
    }));
    const poses = frames.map(({ time }) => ({
      root: Float64Array.of(time, 0, 0, 0, 0, 0, 1), values: new Float64Array(rig.coordinates.length),
    }));
    const rates = frames.map(() => ({
      travel: Float64Array.of(1, 0, 0), turning: new Float64Array(3), values: new Float64Array(rig.coordinates.length),
    }));
    const sample = prepareHoldSamples({
      clip: { id: "source", name: null, duration: 1, loop: "none", tracks: [] },
      rig: { ...rig, rig: { ...rig.rig, joints }, links }, links: [], body: "foot", from: { type: "instant", id: "start" },
      map: { place: { in: { type: "world" }, turn: TRIAL_ORIGIN.rotation, root: TRIAL_ORIGIN },
        pairs: [], contacts: [], slides: [], chains: [], channels: [], ends: [], scale: 1, pace: 1 },
      tolerance: { distance: 0.002, angle: 0.2, time: 0.001 },
    }, [], [0, 1].map((x) => ({ ...touch, link: 1, frame: {
      ...TRIAL_ORIGIN, position: { x, y: 0, z: 0 },
    } })), frames, { poses, rates, kept: [0, 1], distance: 0, angle: 0 }, 1);
    const run = (x: number) => {
      const at = (t: number) => ({ ...TRIAL_ORIGIN, position: { x: x + t, y: 0, z: 0 } });
      const sites: number[] = [];
      sample(x, 0, at(0), at(1), (p) => { sites.push(p.position.x); });
      assert.deepEqual(sites, [x + 0.25, x + 0.75, x, x + 0.5, x + 1]);
      assert.equal(sweeps, 3);
      return { target, tail };
    };
    return [run(0), run(1)];
  });
  assert.ok(counts.every(([one, two]) => one!.tail === 0 && one!.target > 0 && one!.target === two!.target), JSON.stringify(counts));
  assert.deepEqual(counts[0], counts[1]);
});

test("standing hold readers match a full sweep at distinct fractions and through a remote leader", () => {
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
    ...createChain([1, 1, 1], () => ({
      type: "axes", axes: [{ id: "swing", motion: "turn", direction: { x: 1, y: 0, z: 0 },
        rest: 0, range: { least: -90, most: 90 } }],
    })),
    couplings: [{
      type: "table", id: "carry", leader: { of: "part-2" }, follower: { of: "part-0" },
      rows: [{ leader: -90, follower: -45 }, { leader: 90, follower: 45 }],
    }],
  } }));
  const poses = [0, 1].map((i) => ({
    root: Float64Array.of(i, 0, 0, 0, 0, i, 1 - i), values: Float64Array.of(10, -30 * i, 60 * i),
  }));
  const rates = [0, 1].map((i) => ({
    travel: Float64Array.of(1, 0, 0), turning: Float64Array.of(0, 0, i), values: Float64Array.of(0, 4, -i),
  }));
  const read = prepareStandingHold(rig, [{ ...touch, link: 1 }, { ...touch, link: 2 }], { poses, rates });
  const led = orderClipLeaders(rig);
  for (const [link, u] of [[2, 0.5], [1, 0.25], [2, 0.25], [1, 0.5], [2, 0.125]] as const) {
    const pose = joinClipPoses(rig, led, poses[0]!, rates[0]!, poses[1]!, rates[1]!, 1, u);
    const complete = sweepClipPose(rig, pose);
    assert.deepEqual(read(link, 0, 1, u), complete.slice(link * 7, link * 7 + 7));
  }
});

test.each([16, 32])("standing hold readers prepare each root cubic once for %i shuffled probes", (count) => {
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: createChain([1]) }));
  let turns = 0;
  let arrivals = 0;
  const poses = [0, 1, 3].map((x) => ({
    root: Float64Array.of(x, 0, 0, 0, 0, 0, x ? -1 : 1), values: new Float64Array(rig.coordinates.length),
  }));
  const rates = [1, 2, 2].map((speed, i) => ({
    travel: Float64Array.of(speed, 0, 0), values: new Float64Array(rig.coordinates.length),
    get incomingTravel() { ++arrivals; return i === 1 ? Float64Array.of(1, 0, 0) : undefined; },
    get turning() { ++turns; return Float64Array.of(0, 0, 2); },
  }));
  const read = prepareStandingHold(rig, [touch], { poses, rates });
  const results = new Set<Float64Array>();
  for (const i of [1, 0, 1]) {
    for (let k = 0; k < count; ++k) {
      const u = ((7 * k) % count) / count;
      const root = read(0, i, 1, u);
      results.add(root);
      const z = u * (1 - u) * (1 - 2 * u);
      const w = (i === 0 ? 1 : -1) / Math.sqrt(1 + z * z);
      assert.equal(root[0], i ? 1 + 2 * u : u);
      assert.ok(Math.abs(root[5]! - z * w) < 1e-12 && Math.abs(root[6]! - w) < 1e-12);
    }
  }
  assert.equal(results.size, 3 * count);
  assert.ok(turns > 0 && turns <= 6 && arrivals > 0 && arrivals <= 3, JSON.stringify({ turns, arrivals }));
});

test.each([16, 32])("standing hold readers reuse three complete frames over %i sites", (count) => {
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: createChain([1]) }));
  let visits = 0;
  const watch = <T>(rows: T[]) => new Proxy(rows, {
    get(target, key, receiver) {
      if (key === "0" || key === "1") ++visits;
      return Reflect.get(target, key, receiver);
    },
  });
  const poses = watch([0, 1].map((x) => ({
    root: Float64Array.of(x, 0, 0, 0, 0, 0, 1), values: new Float64Array(rig.coordinates.length),
  })));
  const rates = watch([0, 1].map(() => ({
    travel: Float64Array.of(1, 0, 0), turning: new Float64Array(3), values: new Float64Array(rig.coordinates.length),
  })));
  const read = prepareStandingHold(rig, Array.from({ length: count }, () => touch), { poses, rates });
  const retained = new Set<Float64Array>();
  for (let i = 0; i < count; ++i) {
    for (const u of [0.75, 0.25, 0.5]) {
      const root = read(0, 0, 1, u);
      assert.deepEqual(root, Float64Array.of(u, 0, 0, 0, 0, 0, 1));
      assert.equal(root.buffer.byteLength, 56);
      retained.add(root);
    }
  }
  assert.equal(retained.size, 3);
  assert.equal(visits, 12);
});

test.each([16, 32])("standing hold readers retain one terminal frame per fraction over %i intervals", (count) => {
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: createChain([1]) }));
  const poses = Array.from({ length: count + 1 }, (_, x) => ({
    root: Float64Array.of(x, 0, 0, 0, 0, 0, 1), values: new Float64Array(rig.coordinates.length),
  }));
  const rates = poses.map(() => ({
    travel: Float64Array.of(1, 0, 0), turning: new Float64Array(3), values: new Float64Array(rig.coordinates.length),
  }));
  const read = prepareStandingHold(rig, [touch, touch], { poses, rates });
  const saved: Float64Array[] = [];
  const work = watchHost(Map.prototype, "set", () => {
    for (let i = 0; i < count; ++i)
      for (const u of [0.25, 0.5, 0.75]) saved.push(read(0, i, 1, u));
    const reverse: Float64Array[] = [];
    for (let i = count - 1; i >= 0; --i)
      for (const u of [0.75, 0.5, 0.25]) reverse.push(read(0, i, 1, u));
    return reverse;
  });
  assert.equal(new Set(saved).size, 3 * count);
  saved.forEach((frame, i) => {
    assert.equal(frame, work.value.at(-1 - i));
    assert.equal(frame[0], Math.floor(i / 3) + (1 + i % 3) / 4);
    assert.equal(frame.buffer.byteLength, 56);
  });
  assert.equal(work.calls.filter(([, entry]) => entry instanceof Float64Array).length, 3 * count);
  assert.equal(work.calls.filter(([, entry]) => entry instanceof Map).length, count);
});

test.each([16, 32])("moving hold readers share a packed track across %i contacts", (count) => {
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: createChain([1]) }));
  const times = Array.from({ length: count + 1 }, (_, i) => i / count);
  let reads = 0;
  let visits = 0;
  const values = new Proxy(times.flatMap((t) => [t, 0, 0]), {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const root: IClipLink = {
    id: "head", parent: -1, used: true, compare: TRIAL_ORIGIN.rotation,
    rest: { translation: TRIAL_ORIGIN.position, rotation: TRIAL_ORIGIN.rotation, scale: { x: 1, y: 1, z: 1 } },
    rotation: null, scale: null, translation: null,
  };
  const links = new Proxy<IClipLink[]>([root, { ...root, id: "deck", translation: {
    channel: { kind: "node", node: "deck", path: "translation" }, interpolation: "linear", times, values,
  } }], {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/u.test(key)) ++visits;
      return Reflect.get(target, key, receiver);
    },
  });
  const touches: IClipTouch[] = Array.from({ length: count }, () => ({
    ...touch, support: { ...touch.support, link: 1 },
    entry: { ...touch.entry, stands: null, when: { type: "found", speed: 2, distance: 0, least: 0, gap: 0 } },
  }));
  const frames = times.map((time) => ({
    time, jumps: false, places: new Float64Array(), numbers: new Float64Array(),
    turns: new Float64Array(), mirrors: new Float64Array(),
  }));
  const interior = prepareHoldSamples({
    clip: { id: "clip", name: null, duration: 1, loop: "none", tracks: [] },
    rig, links: [], body: "foot", from: { type: "instant", id: "start" },
    map: { place: { in: { type: "world" }, turn: TRIAL_ORIGIN.rotation, root: TRIAL_ORIGIN },
      pairs: [], contacts: [], slides: [], chains: [], channels: [], ends: [], scale: 1, pace: 1 },
    tolerance: { distance: 0.002, angle: 0.2, time: 0.001 },
  }, links, touches, frames, { poses: [], rates: [], kept: [], distance: 0, angle: 0 }, 1);
  const answers = fitContactPlaces(touches, touches.map((_, contact) => ({ contact, during })), frames,
    (_, i) => ({ ...TRIAL_ORIGIN, position: { x: -times[i]!, y: 0, z: 0 } }), touches.map(() => ({})), interior);
  for (const { place, slide } of answers) {
    assert.ok(Math.abs(place.x + 0.5) < 1e-12);
    assert.ok(Math.abs(slide - 0.5) < 1e-12);
  }
  assert.ok(reads > 0 && reads <= values.length, `${reads} reads, ${visits} links`);
  assert.equal(visits, 2);
});

function fit(count: number, hold: IAutoMovieDirections) {
  const places = Float64Array.of(0, 0, 0);
  const turns = Float64Array.of(0, 0, 0, 1);
  const numbers = new Float64Array();
  const mirrors = Float64Array.of(1);
  const frames = Array.from({ length: count }, (_, index): IClipFrame => ({
    time: index / (count - 1), jumps: false, places, turns, mirrors, numbers,
  }));
  let reads = 0;
  const first = { x: -3, y: 1, z: -4 };
  const last = { x: 3, y: 3, z: 4 };
  const seen = frames.map((_, index): IAutoMovieRigidTransform => ({
    rotation: TRIAL_ORIGIN.rotation,
    get position() { ++reads; return index < count / 2 ? first : last; },
  }));
  const [answer] = fitContactPlaces([touch], [{ contact: 0, during }], frames, (_, index) => seen[index]!, [hold]);
  assert.ok(answer);
  return { answer, reads };
}

test("contact fitting visits each recorded position once and keeps the held directions", () => {
  assert.deepEqual(fitContactPlaces([], [], [], () => assert.fail(), []), []);
  for (const count of [2, 32, 64]) {
    const { answer, reads } = fit(count, {});
    assert.ok(Math.abs(answer.place.x) < 1e-12 && Math.abs(answer.place.z) < 1e-12);
    assert.ok(Math.abs(answer.place.y - 2) < 1e-12);
    assert.ok(Math.abs(answer.slide - 5) < 1e-12);
    assert.equal(answer.lift, 3);
    assert.deepEqual(answer.turn, { x: 0, y: 0, z: 0 });
    assert.equal(answer.bent, 0);
    const { answer: free, reads: freeReads } = fit(count, { x: { type: "open" }, y: { type: "rested" } });
    assert.ok(Math.abs(free.slide - 4) < 1e-12 && Math.abs(free.lift - 1) < 1e-12);
    assert.equal(reads, count);
    assert.equal(freeReads, count);
  }
});

test.each([16, 32])("contact fitting visits two distinct moving paths for %i requests", (count) => {
  const times = Array.from({ length: count + 1 }, (_, i) => i / count);
  const frames = times.map((time) => ({
    time, jumps: false, places: new Float64Array(), numbers: new Float64Array(),
    turns: new Float64Array(), mirrors: new Float64Array(),
  }));
  const touches = times.map((_, i) => ({
    ...touch, entry: { ...touch.entry, id: String(i), stands: null },
    point: { ...touch.point, at: { ...touch.point.at, position: { x: i === 1 ? 1 : 0, y: 0, z: 0 } } },
  }));
  let samples = 0;
  let pieces = 0;
  const holds = fitContactPlaces(touches, touches.map((_, contact) => ({ contact, during })), frames,
    (i) => { ++samples; return touches[i]!.point.at; }, touches.map(() => ({})),
    (_, i, a, b, emit) => {
      ++pieces;
      const half = (times[i + 1]! - times[i]!) / 2;
      emit(a, half);
      emit(b, half);
    });
  assert.equal(holds.length, count + 1);
  assert.ok(holds.every(({ place }) => Math.abs(place.x - 1 / (count + 1)) < 1e-12));
  assert.deepEqual([samples, pieces], [2 * (count + 1), 2 * count]);
});

test.each([16, 32])("contact fitting visits shared coordinates linearly including aggregation at %i", (count) => {
  const frames = Array.from({ length: count + 1 }, (_, i) => ({
    time: i / count, jumps: false, places: new Float64Array(), numbers: new Float64Array(),
    turns: new Float64Array(), mirrors: new Float64Array(),
  }));
  let reads = 0;
  const poses = frames.map(({ time }) => ({
    rotation: TRIAL_ORIGIN.rotation,
    position: { get x() { ++reads; return time; }, y: 0, z: 0 },
  }));
  const touches = frames.map((_, i) => ({ ...touch, entry: { ...touch.entry, id: String(i) } }));
  const holds = fitContactPlaces(touches, touches.map((_, contact) => ({ contact, during })), frames,
    (_, index) => poses[index]!, touches.map(() => ({})), (_, __, a, b, emit) => {
      emit(a, 0.5 / count);
      emit(b, 0.5 / count);
    });
  assert.equal(holds.length, count + 1);
  assert.ok(holds.every(({ place, slide }) => place.x === 0.5 && slide === 0.5));
  // Each edge contributes two weighted samples plus the shared endpoints.
  assert.ok(reads > 0 && reads <= 5 * (3 * count + 1), String(reads));
});

test("a long contact keeps both extremes without spreading the recording as arguments", () => {
  const count = 131072;
  const { answer, reads } = fit(count, {});
  assert.ok(Math.abs(answer.slide - 5) < 1e-9);
  assert.equal(answer.lift, 3);
  assert.equal(reads, count);
});


test.each([32, 64])("unrelated spans in %i intervals read only their contact and the approach", (count) => {
  let reads = 0;
  const spans = Array.from({ length: count }, (_, index) => ({
    contact: 0,
    during: {
      get start() { ++reads; return 4 * index + 2; },
      end: 4 * index + 3,
    },
  }));
  const groups = groupClipSpans([touch], spans);
  assert.deepEqual(groups, spans.map((_, index) => [index]));
  assert.ok(reads <= 4 * count, String(reads));
  const row: IClipFrame = {
    time: 0, jumps: false, places: new Float64Array(3), turns: Float64Array.of(0, 0, 0, 1),
    mirrors: Float64Array.of(1), numbers: new Float64Array(),
  };
  const frames = Array.from({ length: count * 4 }, (_, time) => ({ ...row, time }));
  const asked: number[] = [];
  const places = fitContactPlaces([touch], spans, frames, (_, at) => {
    asked.push(at);
    return TRIAL_ORIGIN;
  }, [{}]);
  assert.equal(places.length, count);
  assert.deepEqual(asked, spans.flatMap(({ during: { start, end } }) => [start, end]));
  for (const { during: { start } } of spans) {
    const samples: number[] = [];
    const speed = measureClipArrival(frames, (at) => {
      samples.push(at);
      return 3 * (start - at);
    }, start);
    assert.equal(speed, 3);
    assert.deepEqual(samples, [start, start - 1, start - 2]);
  }
});

test.each([32, 64])("an adjacent chain of %i spans visits endpoints only during indexing", (count) => {
  let reads = 0;
  const spans = Array.from({ length: count }, (_, i) => ({
    contact: 0,
    during: {
      get start() { ++reads; return i; },
      get end() { ++reads; return i + 1; },
    },
  }));
  assert.deepEqual(groupClipSpans([touch], spans), [spans.map((_, i) => i)]);
  assert.ok(reads > 0 && reads <= 4 * count, String(reads));
});

test("a bridge joins touches in the order seen from the first site on each support", () => {
  const other = { ...touch, entry: { ...touch.entry, scale: 2 } };
  const spans = [[2, 4], [6, 8], [0, 2], [4, 6], [2, 6], [10, 11]].map(([start, end], index) => ({
    contact: index === 4 ? 1 : 0,
    during: { start: start!, end: end! },
  }));
  assert.deepEqual(groupClipSpans([touch, other], spans), [[0, 2, 3, 1], [4], [5]]);
});
