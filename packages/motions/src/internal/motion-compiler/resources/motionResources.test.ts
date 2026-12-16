import type { IAutoMovieMotionTransformChannel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionAccess } from "./IMotionAccess";
import type { IMotionBoundResources } from "./IMotionBoundResources";
import type { IMotionObservation } from "./IMotionObservation";
import type { IMotionObservations } from "./IMotionObservations";
import type { IMotionResources } from "./IMotionResources";
import { bindMotionResources } from "./bindMotionResources";
import { motionResources } from "./motionResources";
import { prepareMotionObservations } from "./prepareMotionObservations";

test("duplicate scalar operands retain order and distinct identities cannot alias one revision", (): void => {
  const resources: IMotionResources = motionResources({
    type: "compute", source: "sum", operator: "add",
    left: { type: "slot", slot: 4 }, right: { type: "slot", slot: 4 },
  });
  const bound: IMotionBoundResources = bindMotionResources(resources, (access) => ({
    identity: access.type === "slot" ? access.slot : 9, generation: 6,
  }));
  assert.equal(bound.conservative, false);
  assert.deepEqual(bound.reads.map((item) => item?.identity), [4, 4]);
  assert.deepEqual(bound.writes.map((item) => item?.identity), [9]);
  assert.ok(bindMotionResources(resources, () => undefined).conservative);
});

test("a guarded choice observes only its producer and never reopens the lowered arms", (): void => {
  const resources: IMotionResources = motionResources({
    type: "choice", source: "landing", selector: { type: "contact", slot: 4 },
    labels: ["hit", "miss"],
    get cases(): never { return assert.fail("repeated branch inspection"); },
  }, "scalar");
  let next: number = 0;
  const facts: IMotionObservations = prepareMotionObservations(2, (): number => next++);
  facts.result(4, 8, undefined, 0);
  facts.result(5);
  const choice: IMotionBoundResources = facts.bind(resources, 5);
  assert.deepEqual(choice.reads.map((item) => [item?.generation, item?.instant]), [[8, 0]]);
  assert.equal(choice.resources.reads[0]?.scope, "instant");
  assert.equal(choice.resources.reads[0]?.space, "world");
  assert.equal(choice.resources.writes[0]?.unit, "scalar");
  assert.equal(next, 2);
});

test("a missed flight impact does not require a bounce policy", (): void => {
  const scope: IMotionResources = motionResources({
    type: "solve", source: "flight",
    law: { type: "flightContinuation", impact: 4, bounce: "policy" },
  });
  const known: IMotionObservation = { identity: 7, generation: 5 };
  const missed: IMotionBoundResources = bindMotionResources(scope, (access) => access.type === "input" ? null : known);
  assert.equal(missed.conservative, false);
  assert.deepEqual(missed.reads, [known, null, null, null]);
  const unknown: IMotionBoundResources = bindMotionResources(scope, (access) => access.type === "input" ? undefined : known);
  assert.ok(unknown.conservative);
  assert.ok(bindMotionResources(scope, () => null).conservative);
  assert.deepEqual(scope.reads.filter((item) => item.type === "input").map((item) => item.field),
    ["restitution", "friction", "gyration"]);
  // The impulse occurs at one instant. Its output can be read throughout
  // the free arc, until the flight closes or the next contact occurs.
  assert.ok(scope.reads.every((item) => item.scope === "instant"));
  assert.equal(scope.writes[0]?.scope, "flight");
  let next: number = 0;
  const facts: IMotionObservations = prepareMotionObservations(5, (): number => next++);
  facts.result(4, 5, undefined, 0);
  facts.result(4);
  facts.input("policy", {});
  facts.result(5, 5, { start: 0, end: 2 });
  const hit: IMotionBoundResources = facts.bind(scope, 5);
  assert.equal(hit.reads[0]?.instant, 0);
  assert.equal(hit.reads[0]?.interval, undefined);
  assert.deepEqual(hit.writes[0]?.interval, { start: 0, end: 2 });
  assert.equal(hit.writes[0]?.instant, undefined);
});

test("a curve preserves frame direction, its film window and the endpoint units", (): void => {
  const resources: IMotionResources = motionResources({
    type: "curve", shape: "linear", source: "wrist", start: "touch", end: "release",
    keys: {
      type: "rotation",
      channel: { type: "rotation", entity: "a", name: "wrist", fromFrame: "hand", toFrame: "world" },
      from: { x: 0, y: 0, z: 0, w: 1 }, to: { x: 0, y: 1, z: 0, w: 0 },
    },
  });
  const write: IMotionAccess = resources.writes[0]!;
  assert.ok(write.type === "channel" && write.channel.type === "rotation");
  assert.equal(write.unit, "unit-quaternion");
  assert.deepEqual([write.channel.fromFrame, write.channel.toFrame], ["hand", "world"]);
  assert.deepEqual(resources.reads.map((item) => item.type === "input" && item.name), ["touch", "release"]);
  assert.deepEqual([write.start, write.end], ["touch", "release"]);
  const known: IMotionObservation = { identity: 2, generation: 7, interval: { start: 0.5, end: 1.5 } };
  let next: number = 0;
  const facts: IMotionObservations = prepareMotionObservations(1, (): number => next++);
  facts.result(4, 7, known.interval);
  facts.result(4);
  const witness: IMotionBoundResources = facts.bind(resources, 4);
  const written: IMotionObservation | null | undefined = witness.writes[0];
  const output: IMotionAccess = witness.resources.writes[0]!;
  assert.ok(output.type === "channel");
  Object.assign(output.channel, { toFrame: "corrupted" });
  Object.assign(written!.interval!, { end: 100 });
  const nextOutput: IMotionBoundResources = facts.bind(resources, 4);
  assert.deepEqual(nextOutput.writes[0]?.interval, { start: 0.5, end: 1.5 });
  assert.equal(write.channel.toFrame, "world");
  assert.notEqual(written?.interval, known.interval);
  assert.deepEqual(nextOutput.writes[0]?.interval, known.interval);
  assert.equal(written?.generation, 7);
  assert.equal(next, 1);
  assert.ok(bindMotionResources(resources, () => known).conservative);
  assert.equal(bindMotionResources(resources, () => ({
    ...known, frames: [[1, 2]], destination: [[2, 3]],
  })).conservative, false);
});

test("a vehicle course may defer its surface read even when both generations are known", (): void => {
  let next: number = 0;
  const observations: IMotionObservations = prepareMotionObservations(1, (): number => next++);
  const resources: IMotionResources = motionResources({
    type: "solve", source: "drive", law: { type: "ackermannDrive", vehicle: "car", course: "road" },
  });
  observations.input("road", {
    get surface(): never { return assert.fail("surface read during observation"); },
    get slips(): never { return assert.fail("slip read during observation"); },
  }, 7);
  observations.input("car", {}, 4);
  observations.result(5);
  const result: IMotionBoundResources = observations.bind(resources, 5);
  assert.deepEqual(result.reads.map((input) => input?.generation), [4, 7]);
  assert.ok(result.conservative);
});

test("a versioned opaque input remains an ordered barrier", (): void => {
  const resources: IMotionResources = motionResources({ type: "opaque", input: "query", source: "contact" });
  assert.equal(resources.order, "barrier");
  assert.ok(bindMotionResources(resources, () => ({ identity: 1, generation: 2 })).conservative);
});

test("binding identities are local to an activation and never inspect a live token", (): void => {
  let next: number = 0;
  function allocate(): number { return next++; }
  const resources: IMotionResources = motionResources({ type: "read", input: "value", source: "input" });
  const token: object = new Proxy({}, {
    get: () => assert.fail("live read"), ownKeys: () => assert.fail("live scan"),
    getOwnPropertyDescriptor: () => assert.fail("live descriptor"),
  });
  const first: IMotionObservations = prepareMotionObservations(4, allocate);
  first.input("value", token, 2);
  first.result(0);
  const prior: IMotionBoundResources = first.bind(resources, 0);
  first.input("value", token, 3);
  const updated: IMotionBoundResources = first.bind(resources, 0);
  assert.equal(updated.reads[0]?.identity, prior.reads[0]?.identity);
  assert.equal(prior.reads[0]?.generation, 2);
  assert.equal(updated.reads[0]?.generation, 3);
  const second: IMotionObservations = prepareMotionObservations(4, allocate);
  second.input("value", token, 3);
  second.result(0);
  assert.notEqual(second.bind(resources, 0).writes[0]?.identity, prior.writes[0]?.identity);
});

test("an absent impact suppresses even a previously bound policy at that operation", (): void => {
  let id: number = 0;
  const facts: IMotionObservations = prepareMotionObservations(2, (): number => id++);
  const resources: IMotionResources = motionResources({
    type: "solve", source: "bounce",
    law: { type: "flightContinuation", impact: 6, bounce: "policy" },
  });
  facts.input("policy", {});
  facts.result(6);
  facts.miss(6);
  facts.result(7);
  const result: IMotionBoundResources = facts.bind(resources, 7);
  assert.deepEqual(result.reads.slice(1), [null, null, null]);
  assert.equal(result.conservative, false);
});

test("a refused flight cannot inherit a sibling plane or material observation", (): void => {
  let id: number = 0;
  const facts: IMotionObservations = prepareMotionObservations(1, (): number => id++);
  const plane: object = new Proxy({}, { get: (): never => assert.fail("reading a suppressed plane") });
  facts.input("floor", plane, 3);
  facts.input("bounce", {}, 7);
  for (const launch of [0, 3]) {
    const hit: number = launch + 1;
    const next: number = hit + 1;
    facts.result(launch);
    facts.result(hit);
    facts.result(next);
    if (launch === 3) {
      facts.refuse(launch);
      facts.refuse(hit);
    }
    const impact: IMotionBoundResources = facts.bind(motionResources({
      type: "solve", source: "contact", law: { type: "flightImpact", flight: launch, plane: "floor" },
    }), hit);
    const response: IMotionBoundResources = facts.bind(motionResources({
      type: "solve", source: "bounce", law: { type: "flightContinuation", impact: hit, bounce: "bounce" },
    }), next);
    assert.equal(impact.reads[0]?.generation, 1);
    assert.equal(response.reads[0]?.generation, 1);
    for (const item of impact.reads.slice(1))
      if (launch === 0) assert.equal(item?.generation, 3);
      else assert.equal(item, null);
    for (const item of response.reads.slice(1))
      if (launch === 0) assert.equal(item?.generation, 7);
      else assert.equal(item, null);
  }
});

test("a refused parent suppresses the clocks and a separately materialized child", (): void => {
  let id: number = 0;
  const facts: IMotionObservations = prepareMotionObservations(5, (): number => id++);
  for (const name of ["at", "start", "end"])
    facts.input(name, { get value(): never { return assert.fail("clock read"); } });
  const root: IAutoMovieMotionTransformChannel = {
    type: "transform", entity: "car", name: "body", fromFrame: "body", toFrame: "world",
  };
  const local: IAutoMovieMotionTransformChannel = {
    type: "transform", entity: "car", name: "lever", fromFrame: "lever", toFrame: "body",
  };
  facts.result(2, 9, { start: 1, end: 4 }, undefined, local);
  for (const movement of [0, 4]) {
    const parent: number = movement + 1;
    const composed: number = movement + 3;
    facts.result(movement);
    if (movement === 0) {
      facts.refuse(movement);
      facts.result(parent);
      facts.refuse(parent);
      facts.result(composed);
    } else {
      facts.result(parent, 8, { start: 0, end: 3 }, undefined, root);
      facts.result(composed, 10, { start: 1, end: 3 }, undefined, { ...local, toFrame: "world" });
    }
    const capture: IMotionResources = motionResources({
      type: "capture", source: "root", movement, channel: root, instant: "at", start: "start", end: "end",
    });
    const compose: IMotionResources = motionResources({
      type: "composeFrame", source: "lever", parent, local: 2,
    });
    const clocks: IMotionBoundResources = facts.bind(capture, parent);
    const result: IMotionBoundResources = facts.bind(compose, composed);
    assert.ok(result.conservative);
    assert.ok(result.reads[0]);
    if (movement === 0) {
      assert.deepEqual(clocks.reads.slice(1), [null, null, null]);
      assert.equal(result.reads[1], null);
      const child: IMotionAccess = result.resources.reads[1]!;
      assert.ok(child.type === "slot" && child.guard);
      Object.assign(child.guard, { slot: 2 });
      assert.equal(facts.bind(compose, composed).reads[1], null);
    } else {
      assert.deepEqual(clocks.reads.slice(1).map((item) => item?.generation), [5, 5, 5]);
      assert.deepEqual(result.reads.map((item) => item?.generation), [8, 9]);
      assert.equal(result.reads[1]?.channel?.toFrame, "body");
      assert.equal(result.writes[0]?.channel?.toFrame, "world");
      assert.deepEqual(result.writes[0]?.interval, { start: 1, end: 3 });
      Object.assign(result.reads[1]!.channel!, { toFrame: "corrupted" });
      Object.assign(result.writes[0]!.channel!, { fromFrame: "corrupted" });
      const repeated: IMotionBoundResources = facts.bind(compose, composed);
      assert.equal(repeated.reads[1]?.channel?.toFrame, "body");
      assert.equal(repeated.writes[0]?.channel?.fromFrame, "lever");
    }
  }
});
