import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { enteredSupports } from "./enteredSupports";
import type { IHumanAction } from "./IHumanAction";

const row: Reader.IAction = {
  performer: "a", action: "rest", program: "rest", occurrence: { root: "rest", path: [], iterations: [] },
  role: null, overlay: null, entry: 2, interval: { start: 2, end: 3 }, decisive: null,
  requested: undefined, entryBase: "seated", exitBase: "seated", defaults: [], variations: [], events: [],
  instants: [{ name: "start", filmSecond: 2 }, { name: "end", filmSecond: 3 }],
};
const fixed: Frame = { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
const seat: Reader.IContact = {
  performer: "a", action: "sit", start: 1, end: 2, part: "seat", kind: "seat",
  support: { kind: "prop", subject: "bench", point: "pad" }, counterpart: "bench",
};
const foot: Reader.IContact = { ...seat, part: "leftFoot", kind: "plant", counterpart: null,
  support: { kind: "ground", point: { x: 0, y: 0, z: 0 } } };
const handle: Reader.IContact = { ...seat, part: "leftHand", kind: "grip",
  support: { kind: "prop", subject: "bench", point: "rail", carries: false } };

test("stationary entry checks even unloaded fixed grips and retains their actual shares", () => {
  const part = { type: "entered", props: { require: { stationary: true } } } as const;
  const action = { row, parts: [part] };
  for (const contact of [handle, { ...handle, load: 0 }, { ...handle, load: 0.75 }, { ...seat, load: 0 }]) {
    assert.equal(enteredSupports(action, part, [contact], () => undefined).success, false);
    const next = enteredSupports(action, part, [contact], (id, point) =>
      id === "bench" && (point === "rail" || point === "pad") ? fixed : undefined);
    assert.ok(next.success);
    assert.deepEqual(next.value, [{ ...contact, action: "rest", start: 2, end: 3 }]);
  }
});

test("entry needs the requested bearing feet on the incoming side of a seam", () => {
  const part = { type: "entered", props: { require: { stationary: true, planted: ["left", "right"] } } } as const;
  const action = { row, parts: [part] };
  const right: Reader.IContact = { ...foot, part: "rightFoot", kind: "pivot" };
  for (const missing of [{ ...right, start: 2 }, { ...right, end: 1 }, { ...right, performer: "b" },
    { ...right, load: 0 }])
    assert.equal(enteredSupports(action, part, [seat, foot, missing], () => fixed).success, false);
  const good = enteredSupports(action, part, [seat, foot, right], () => fixed);
  assert.ok(good.success);
  assert.deepEqual(good.value.map((c) => c.part), ["seat", "leftFoot", "rightFoot"]);
});

test("arm release keeps the grip and drops the arm bearing without copying carried objects or strikes", () => {
  const part = { type: "entered", props: { releaseArm: "left" } } as const;
  const next = enteredSupports({ row, parts: [part] }, part, [
    { ...seat, part: "leftUpperArm", kind: "bear" }, { ...handle, load: 0.25 },
    { ...handle, part: "rightHand", support: { kind: "prop", subject: "box" } },
    { ...foot, kind: "strike" }, foot,
  ]);
  assert.ok(next.success);
  assert.deepEqual(next.value.map((c) => [c.part, c.load]), [["leftHand", 0.25], ["leftFoot", undefined]]);
});
