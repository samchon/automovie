import type {
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";
import { AutoMovieGeometryPhysics as Geometry } from "@automovie/geometry";

import { installAudit } from "../audit/installAudit";
import { bindEntity } from "../movement/bindEntity";
import { prepareEntityClock } from "../movement/prepareEntityClock";
import type { IPlacedTrack } from "./IPlacedTrack";
import { MotionEnvelope } from "./MotionEnvelope";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { prepareRootTracks } from "./prepareRootTracks";
import { retainedMotion } from "./retainedMotion";

const interval = { start: 0, end: 0.1 };
const vector = (x: number) => ({ x, y: 0, z: 0 });
const frame = (x: number) => ({ position: vector(x), rotation: { ...vector(0), w: 1 } });
const channel = { type: "position", entity: "a", name: "root", frame: "world" } as const;
const track: IPlacedTrack = {
  performer: "a", action: "cross", start: 0, end: 0.1, stop: 0.1,
  command: { type: "curve", start: "start", end: "end", shape: "linear",
    keys: { type: "position", channel, from: vector(0), to: vector(1) } },
};

function body(id: string, x: number, tracks: IPlacedTrack[]) {
  const subject: Reader.ISubject = {
    id, root: frame(x), placement: null, frames: [], velocity: vector(0), angularVelocity: vector(0),
    clinical: null, polygon: null, bones: null, motion: null, layers: [], travel: [], limbs: [], bindings: [], surfaces: [], coverage: null,
  };
  const shape: Shape = { id, entryId: id, partId: "solid", frame: frame(x), material: null,
    geometry: { kind: "sphere", radius: 0.05 }, anchored: false, bounds: { min: vector(x), max: vector(x) } };
  return prepareRootTracks(subject, [shape], tracks, interval);
}

test("entry pose queries omit solid projection without changing the displayed subject", () => {
  const { subject, shapes } = body("a", 0, []).sample({ filmSecond: 0 });
  let reads = 0;
  const solids = Array.from({ length: 32 }, (_, i) => ({
    ...shapes[0]!, get id() { ++reads; return String(i); },
  }));
  const plan = prepareRootTracks(subject, solids, [track], interval);
  reads = 0;
  const entry = plan.sample({ filmSecond: 0.05 }, undefined, undefined, "subject");
  assert.equal(reads, 0);
  assert.equal(entry.shapes.length, 0);
  const displayed = plan.sample({ filmSecond: 0.05 });
  assert.equal(reads, solids.length);
  assert.deepEqual(entry.subject, displayed.subject);
});

test("a linear root reaches 10 m/s and crosses a blocker between clear endpoints", () => {
  const plans = [body("a", 0, [track]), body("b", 0.5, [])];
  const envelope = new MotionEnvelope(plans);
  const bound = envelope.bound("a", interval);
  assert.equal(bound?.maximumSpeed, 10);
  assert.equal(plans[0]!.sample({ filmSecond: 0.05 }).subject.root.position.x, 0.5);
  assert.equal(plans[0]!.sample({ filmSecond: 0.05 }).subject.velocity?.x, 10);
  const reader = preparePerformanceReader({
    actions: [], events: [], custody: [], cues: [], contacts: [], interactions: [], simulations: [],
  }, interval, (instant) => {
    const rows = plans.map((plan) => plan.sample(instant));
    return { success: true, value: { ...instant, performers: rows.map((row) => row.subject),
      shapes: rows.flatMap((row) => row.shapes), effects: [], groupContacts: [], inHand: [], flights: [] } };
  });
  Object.defineProperty(reader, retainedMotion, { value: envelope });
  const assessment = installAudit({ prepare: () => ({ success: true, value: reader }) })
    .inspect(reader, { interval, pair: ["a", "b"], clearance: 0, representation: "proxy" });
  assert.ok(assessment.success && assessment.value.verdict.type === "violation");
  assert.equal(assessment.value.verdict.witness.filmTime, 0.05);
});

test("all crossing proxy pairs share one midpoint observation and keep their own witnesses", () => {
  function group(id: string, x: number, tracks: IPlacedTrack[]) {
    const { subject, shapes } = body(id, x, []).sample({ filmSecond: 0 });
    return prepareRootTracks(subject, Array.from({ length: 4 }, (_, i) => ({
      ...shapes[0]!, id: String(i),
    })), tracks, interval);
  }
  const plans = [group("a", 0, [track]), group("b", 0.5, [])];
  let midpoints = 0;
  const reader = preparePerformanceReader({
    actions: [], events: [], custody: [], cues: [], contacts: [], interactions: [], simulations: [],
  }, interval, (instant) => {
    if (instant.filmSecond === 0.05) ++midpoints;
    const rows = plans.map((plan) => plan.sample(instant));
    return { success: true, value: { ...instant, performers: rows.map((row) => row.subject),
      shapes: rows.flatMap((row) => row.shapes), effects: [], groupContacts: [], inHand: [], flights: [] } };
  });
  Object.defineProperty(reader, retainedMotion, { value: new MotionEnvelope(plans) });
  const assessment = installAudit({ prepare: () => ({ success: true, value: reader }) })
    .inspect(reader, { interval, pair: ["a", "b"], clearance: 0, representation: "proxy" });
  assert.ok(assessment.success && assessment.value.verdict.type === "violation");
  assert.equal(midpoints, 1);
  assert.equal(assessment.value.evidence.length, 16);
  for (const { verdict } of assessment.value.evidence)
    assert.ok(verdict.type === "violation" && verdict.witness.filmTime === 0.05);
});

test("separated swept actors need no narrow phase until their requested clearance overlaps", () => {
  function group(id: string, x: number, tracks: IPlacedTrack[]) {
    const { subject, shapes } = body(id, x, []).sample({ filmSecond: 0 });
    return prepareRootTracks(subject, Array.from({ length: 16 }, (_, i) => ({
      ...shapes[0]!, id: String(i),
    })), tracks, interval);
  }
  const plans = [group("a", 0, [track]), group("b", 2, [])];
  const reader = preparePerformanceReader({
    actions: [], events: [], custody: [], cues: [], contacts: [], interactions: [], simulations: [],
  }, interval, (instant) => {
    const rows = plans.map((plan) => plan.sample(instant));
    return { success: true, value: { ...instant, performers: rows.map((row) => row.subject),
      shapes: rows.flatMap((row) => row.shapes), effects: [], groupContacts: [], inHand: [], flights: [] } };
  });
  Object.defineProperty(reader, retainedMotion, { value: new MotionEnvelope(plans) });
  const audit = installAudit({ prepare: () => ({ success: true, value: reader }) });
  const distance = vi.spyOn(Geometry, "preparePhysicalShapePairDistance");
  try {
    const far = audit.inspect(reader, { interval, pair: ["a", "b"], clearance: 0.8, representation: "proxy" });
    assert.ok(far.success && far.value.verdict.type === "proof");
    assert.equal(distance.mock.calls.length, 0);
    const near = audit.inspect(reader, { interval, pair: ["a", "b"], clearance: 1, representation: "proxy" });
    assert.ok(near.success && near.value.verdict.type === "violation");
    assert.equal(distance.mock.calls.length, 16 * 16);
  } finally {
    distance.mockRestore();
  }
});

test("a spatial enclosure proves separation without a rate only for disjoint sweeps", () => {
  class Unrated extends MotionEnvelope {
    public override bound(id: string, window: Reader["interval"]) {
      const bound = super.bound(id, window)!;
      return { ...bound, maximumSpeed: null, pieces: bound.pieces.map((piece) => ({ ...piece, maximumSpeed: null })) };
    }
  }
  for (const x of [2, 0.5]) {
    const plans = [body("a", 0, [track]), body("b", x, [])];
    const reader = preparePerformanceReader({
      actions: [], events: [], custody: [], cues: [], contacts: [], interactions: [], simulations: [],
    }, interval, (instant) => {
      const rows = plans.map((plan) => plan.sample(instant));
      return { success: true, value: { ...instant, performers: rows.map((row) => row.subject),
        shapes: rows.flatMap((row) => row.shapes), effects: [], groupContacts: [], inHand: [], flights: [] } };
    });
    Object.defineProperty(reader, retainedMotion, { value: new Unrated(plans) });
    const result = installAudit({ prepare: () => ({ success: true, value: reader }) })
      .inspect(reader, { interval, pair: ["a", "b"], clearance: 0, representation: "proxy" });
    assert.ok(result.success);
    assert.equal(result.value.verdict.type, x === 2 ? "proof" : "undecided");
  }
});

test("a held jump at closing keeps the incoming limit and the terminal pose distinct", () => {
  const plan = body("a", 0, [track, { ...track, start: 0.1, action: "jump",
    command: { type: "hold", start: "end", end: "end",
      constant: { type: "position", channel, value: vector(3) } } }]);
  assert.equal(plan.sample({ filmSecond: 0.1, side: "left" }).subject.root.position.x, 1);
  assert.equal(plan.sample({ filmSecond: 0.1 }).subject.root.position.x, 3);
  assert.equal(new MotionEnvelope([plan]).bound("a", interval)?.bounds.max.x, 3.05);
});

test("an entity course owns its entry and the exact cut holds through playback", () => {
  const initial = body("carrier", 4, []).sample({ filmSecond: 0 });
  const clock = prepareEntityClock({ type: "entity", start: 0.02, end: 0.1,
    course: { type: "translation", frame: frame(0), velocity: vector(10) } });
  assert.ok(clock);
  const movement = bindEntity(clock, null);
  assert.ok(movement);
  const plan = prepareRootTracks(initial.subject, initial.shapes, [], interval, [{ body: movement, stop: 0.05 }]);
  assert.equal(plan.sample({ filmSecond: 0.02, side: "left" }).subject.root.position.x, 4);
  assert.equal(plan.sample({ filmSecond: 0.02 }).subject.root.position.x, 0.2);
  assert.equal(plan.sample({ filmSecond: 0.05, side: "left" }).subject.velocity?.x, 10);
  assert.equal(plan.sample({ filmSecond: 0.08 }).shapes[0]?.frame.position.x, 0.5);
  assert.equal(new MotionEnvelope([plan]).bound("carrier", interval), null);
});

test("each cast audit builds exactly one enclosure per actor across all pairs", () => {
  const plans = [body("a", 0, [track]), body("b", 0.5, []), body("c", 2, []), body("d", 4, [])];
  const envelope = new MotionEnvelope(plans);
  const calls = vi.spyOn(envelope, "bound");
  const reader = preparePerformanceReader({
    actions: [], events: [], custody: [], cues: [], contacts: [], interactions: [], simulations: [],
  }, interval, (instant) => {
    const rows = plans.map((plan) => plan.sample(instant));
    return { success: true, value: { ...instant, performers: rows.map((row) => row.subject),
      shapes: rows.flatMap((row) => row.shapes), effects: [], groupContacts: [], inHand: [], flights: [] } };
  });
  Object.defineProperty(reader, retainedMotion, { value: envelope });
  const motion = installAudit({ prepare: () => ({ success: true, value: reader }) });
  for (const numerator of [10, 120]) {
    calls.mockClear();
    const report = motion.audit(reader, { numerator, denominator: 1 });
    assert.ok(report.success);
    assert.deepEqual(report.value.map((check) => check.verdict.type),
      ["violation", "proof", "proof", "proof", "proof", "proof"]);
    assert.deepEqual(calls.mock.calls.map(([id]) => id), ["a", "b", "c", "d"]);
  }
});
