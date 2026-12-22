import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryTransform as Transform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ISupportInput } from "./ISupportInput";
import { supportWindows } from "./supportWindows";

const root: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: Q.identity() };

function enter(times: readonly [string, number][], station: ISupportInput["station"] = () => undefined): ISupportInput {
  return {
    root, bones: [], joints: [], times: new Map(times), entry: [], end: 1, station,
    rig: { parents: new Map(), sites: new Map([["seat", { bone: "hips", frame: root }],
      ["heelRight", { bone: "rightFoot", frame: root }], ["ballRight", { bone: "rightFoot", frame: root }]]) },
    row: { action: "fold", performer: "a", program: "transfer", occurrence: { root: "fold", path: ["fold"], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 1 }, entryBase: "seated", exitBase: "kneeling",
      defaults: [], variations: [], requested: undefined, events: [], decisive: null, instants: [] },
  };
}

test("a seat schedules only its declared linked stations and rejects missing targets", () => {
  const windows = (present: boolean) => supportWindows(enter([["load", 0.5]], (target) => {
    if (!("type" in target)) return undefined;
    if (target.type === "seat") return { frame: root, support: { kind: "prop", subject: "body", point: "seat" },
      seat: { kind: "seat", id: "seat", extent: null, frame: Transform.identity(), footrests: { right: "rest" } } };
    if (target.type === "site" && target.site === "rest" && present)
      return { frame: root, support: { kind: "prop", subject: "body", point: target.site } };
    return undefined;
  }), { contacts: [{ effector: { type: "pelvis" }, target: {
    type: "seat", seat: { carrier: "body", point: "seat" }, contacts: [
      { type: "footrest", side: "right", start: "load" },
      { type: "handhold", side: "left", start: "load" },
    ],
  } }] });
  const placed = windows(true);
  assert.ok(placed.success);
  assert.deepEqual(placed.value.bearings.map((b) => [b.site, b.start]), [["seat", 0], ["ballRight", 0.5]]);
  assert.equal(windows(false).success, false);
});

test("a part is lifted most on its way between two contacts and turns only on a target", () => {
  const ball = { type: "foot", side: "right", point: "ball" } as const;
  const place = { type: "world", transform: root } as const;
  const windows = (apex: string, further: { heading?: number; target?: typeof place } = {}) => supportWindows(
    enter([["release", 0.25], ["high", 0.375], ["land", 0.75], ["late", 0.875]], () => ({ frame: root, support: { kind: "ground", height: 0 } })),
    { contacts: [{ effector: { type: "pelvis" } }, { effector: ball, end: "release" }, { effector: ball, start: "land", apex, ...further }] });
  const turned = windows("high", { target: place, heading: 90 });
  assert.ok(turned.success);
  const landed = turned.value.bearings.find(({ start }) => start === 0.75)!;
  assert.equal(landed.apex, 0.375);
  assert.equal(landed.headed, true);
  assert.ok(Math.abs(landed.frame!.rotation.y - Math.SQRT1_2) < 1e-12);
  for (const apex of ["release", "land", "late", "missing"]) assert.equal(windows(apex).success, false);
  assert.equal(windows("high", { heading: 90 }).success, false);
});

test("a heel and ball can share an instant but cannot overlap during a pivot", () => {
  const windows = (start: number) => supportWindows(enter([["release", 0.5], ["land", start]]), { contacts: [
    { effector: { type: "foot", side: "right", point: "heel" }, kind: "pivot", end: "release" },
    { effector: { type: "foot", side: "right", point: "ball" }, kind: "pivot", start: "land" },
  ] });
  const joined = windows(0.5);
  assert.ok(joined.success);
  assert.deepEqual(joined.value.bearings.map((b) => b.site), ["heelRight", "ballRight"]);
  assert.equal(windows(0.25).success, false);
  assert.equal(windows(0.75).success, false);
});
