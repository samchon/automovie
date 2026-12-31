import type { IAutoMovieModelRepeat } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import type { IModelInput } from "./IModelInput";
import { ModelIssues } from "./ModelIssues";
import { expandModel } from "./expandModel";

const BASE: IModelInput = {
  id: "row", family: "row", name: "row", stands: false, dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [], connections: [], sites: [], joints: [], materials: [], images: [], fragments: [], lines: [], physics: null,
};
const POST = { id: "post", shape: { type: "box", width: 1, height: 1, depth: 1 } } as const;
const ACROSS = { x: 1, y: 0, z: 0 };

test("a crossed line uses two copy numbers and cycles colors independently of the stride", () => {
  const repeat: IAutoMovieModelRepeat = {
    parts: ["post"], course: { type: "line", along: "y", align: "min" },
    count: 3, first: 1, spacing: 2,
    cross: { along: "x", count: 2, first: 1, spacing: 4 },
    colors: { post: ["#110000", "#220000", "#330000"] },
    sites: [{ id: "top", at: { part: "post" } }],
  };
  const expanded = expandModel({ ...BASE, parts: [POST], repeats: [repeat] }, none());
  const rows = expanded.model.parts.map((part) => {
    const { x, y } = expanded.frame(part, identity)!.translation;
    return [part.id, x, y, part.color];
  });
  assert.deepEqual(rows, [
    ["post-1-1", 0, 0, "#110000"], ["post-1-2", 0, 2, "#220000"], ["post-1-3", 0, 4, "#330000"],
    ["post-2-1", 4, 0, "#220000"], ["post-2-2", 4, 2, "#330000"], ["post-2-3", 4, 4, "#110000"],
  ]);
  assert.deepEqual(expanded.model.sites.map(({ at }) => at.part), rows.map(([id]) => id));
});

test("fills the ordered complement of overlapping cuts and ends a cell at its own opening", () => {
  const course = { type: "line", length: 8, along: "x", align: "center" } as const;
  const exclude = [[1, 3], [-2, 1.5], [-6, -3], [3.25, 3.25]] as const;
  const base = { ...BASE, parts: [POST] };
  const { model, frame } = expandModel({ ...base, repeats: [
    { parts: ["post"], course, fill: { length: "width", exclude } },
  ] }, none());
  assert.deepEqual(model.parts.map((part) => [
    frame(part, identity)!.translation.x, part.shape.type === "box" && part.shape.width,
  ]), [[-2.5, 1], [3.5, 1]]);
  const posts = expandModel({ ...base, repeats: [{
    parts: ["post"], course: { ...course, space: "start" },
    spacing: { most: 0.5 }, fill: { exclude },
    sites: [{ id: "end", at: { part: null, copy: "next" } }],
  }] }, none());
  assert.deepEqual(posts.model.parts.map((part) => posts.frame(part, identity)!.translation.x), [-3, -2.5, 3, 3.5]);
  assert.deepEqual(posts.model.sites.map((site) => posts.frame(site.at, identity)!.translation.x), [-2.5, -2, 3.5, 4]);
  for (const part of posts.model.parts) assert.deepEqual(part.shape, POST.shape);
  const empty = expandModel({ ...base, repeats: [
    { parts: ["post"], course, fill: { length: "width", exclude, intervals: { only: [] } } },
  ] }, none());
  assert.deepEqual(empty.model.parts, []);
});

test("a contact fit requires explicit names across courses and produces no pair for an empty course", () => {
  const course = { type: "line", length: 8, along: "x", align: "center" } as const;
  const parts = [POST, { ...POST, id: "rail" }];
  const fit = { parts: ["post", "rail"], contact: ACROSS };
  const empty = expandModel({
    ...BASE, parts, fits: [fit],
    repeats: [{ parts: ["post"], course, fill: { length: "width", intervals: { only: [] } } }],
  }, none());
  assert.deepEqual(empty.model.fits, []);
  const issues = new ModelIssues();
  const { model, path } = expandModel({
    ...BASE, parts,
    fits: [fit, { ...fit, parts: ["post", "rail-1"] }, { ...fit, parts: ["rail-0", "post-1"] }],
    repeats: parts.map(({ id }) => ({ parts: [id], count: 2, course })),
  }, issues);
  assert.deepEqual(issues.errors.map(({ segments }) => segments), [["fits", 0, "parts"]]);
  assert.deepEqual(model.fits!.map((pair) => [pair.parts, path(pair)]), [
    [["post-0", "rail-1"], ["fits", 1]],
    [["post-1", "rail-1"], ["fits", 1]],
    [["rail-0", "post-1"], ["fits", 2]],
  ]);
});

test("distributes each channel to the repeated targets without dividing its factor again", () => {
  const output = { channel: "flow", factor: 0.125, to: { type: "stream", part: "post", speed: 3, falls: 2 } } as const;
  const fixed = { channel: "width", factor: 2, to: { type: "scale", part: "base", axis: "x" } } as const;
  const { model, path } = expandModel({
    ...BASE,
    parts: [POST, { ...POST, id: "base" }],
    repeats: [{ parts: ["post"], count: 3, course: { type: "circle" } }],
    outputs: [output, fixed],
  }, none());
  assert.deepEqual(model.outputs, [
    ...["post-0", "post-1", "post-2"].map((part) => ({ ...output, to: { ...output.to, part } })),
    fixed,
  ]);
  assert.deepEqual(model.outputs!.map(path), [["outputs", 0], ["outputs", 0], ["outputs", 0], ["outputs", 1]]);
  assert.equal(output.to.part, "post");
});

/** Issues of a model in which nothing may differ from its declaration. */
function none(): ModelIssues {
  const issues = new ModelIssues();
  issues.tell = (_producer, _kind, _segments, reason): never => assert.fail(reason);
  return issues;
}

/**
 * 1. A repeat that names an unknown template and one without a usable count are told at
 *    their own places, and the rest of the model is copied.
 * 2. What hangs on the parts of the second is left out with it.
 */
test("copies the rest of a model beside a repeat that cannot be read", (): void => {
  const issues = new ModelIssues();
  const line = { type: "line", along: "x", align: "min" } as const;
  const { model, path } = expandModel({
    ...BASE, parts: [POST, { ...POST, id: "rail" }, { ...POST, id: "floor" }],
    sites: [{ id: "top", at: { part: "floor" } }],
    repeats: [
      { parts: ["post", "ghost"], count: 2, spacing: 2, course: line },
      { parts: ["rail"], count: 0, spacing: 2, course: line },
    ],
  }, issues);
  assert.deepEqual(model.parts.map(({ id }) => id), ["post-0", "post-1", "floor"]);
  assert.deepEqual(issues.errors.map(({ segments }) => segments), [["repeats", 0, "parts", 1], ["repeats", 1]]);
  assert.equal(issues.blocked.get("rail"), issues.errors[1]);
  assert.deepEqual(path(model.sites[0]!), ["sites", 0]);
});

test("a model stands on every copy of a repeated part that it names", (): void => {
  const { model } = expandModel({
    ...BASE, stands: ["post", "floor"], parts: [POST, { ...POST, id: "floor" }, { ...POST, id: "tail" }],
    repeats: [{ parts: ["post"], count: 2, spacing: 2, course: { type: "line", along: "x", align: "min" } }],
  }, none());
  assert.deepEqual(model.stands, ["post-0", "post-1", "floor"]);
});

/**
 * 1. A strap names the part it goes round in `round`, and each copy goes round
 *    its own post.
 * 2. A room's gate names the joint of the same copy, and one that is not repeated
 *    by its own name.
 */
test("renames a part and a contact whatever field names them", (): void => {
  const { model } = expandModel({
    ...BASE,
    parts: [POST, { id: "strap", shape: {
      type: "strap", round: "post", plane: { part: "post" }, toward: ACROSS, from: { part: "post" }, to: { part: "post" },
      radius: 0.01, segments: 4,
    } }],
    repeats: [{
      parts: ["post", "strap"], count: 2, spacing: 2, course: { type: "line", along: "x", align: "min" },
      joints: [{ id: "lid", kind: "hinge", at: { part: "strap" }, carries: ["strap"], rides: null, travel: 90 }],
      sites: [
        { id: "room", at: { part: "post" }, gate: "lid" },
        { id: "hall", at: { part: "post" }, gate: "door" },
      ],
    }],
  }, none());
  const straps = model.parts.filter(({ id }) => id.startsWith("strap"));
  assert.deepEqual(straps.map(({ shape }) =>
    shape.type === "strap" && "round" in shape && [shape.round, shape.plane.part, shape.to.part]),
    [["post-0", "post-0", "post-0"], ["post-1", "post-1", "post-1"]]);
  assert.deepEqual(model.sites.map(({ id, gate }) => [id, gate]),
    [["room0", "lid0"], ["hall0", "door"], ["room1", "lid1"], ["hall1", "door"]]);
});

/**
 * 1. All doors follow the first one, which has no coupling of its own.
 * 2. Each slat lifts the next one, and the last lifts none. On a closed course it lifts the
 *    first one.
 * 3. The number of the copy stands in its formula, and no `copy` is left in what a rig reads.
 * 4. A copy of a joint that the repeat does not make is told.
 */
test("a coupling names a joint of another copy", (): void => {
  const door = { id: "door", kind: "hinge", at: { part: "post" }, carries: ["post"], rides: null, travel: 90 } as const;
  const couple = (coupling: IAutoMovieModelRepeat.ICoupling, closed: boolean = false, issues: ModelIssues = none()): readonly object[] =>
    expandModel({
      ...BASE, parts: [POST],
      repeats: [{
        parts: ["post"], count: 3, joints: [door], couplings: [coupling],
        ...(closed ? { course: { type: "circle" } } : { spacing: 2, course: { type: "line", along: "x", align: "min" } }),
      }],
    }, issues).model.rig?.couplings ?? [];
  const lift = { type: "stroke", id: "lift", leader: { of: "door" }, follower: { of: "door", copy: "next" } } as const;
  const lifted = (id: number, follower: number): object =>
    ({ type: "stroke", id: `lift${id}`, leader: { of: `door${id}` }, follower: { of: `door${follower}` } });
  assert.deepEqual(couple(lift), [lifted(0, 1), lifted(1, 2)]);
  assert.deepEqual(couple(lift, true), [lifted(0, 1), lifted(1, 2), lifted(2, 0)]);
  const fan = { type: "formula", id: "fan", leader: { of: "door", copy: "last" }, follower: { of: "door" } } as const;
  assert.deepEqual(couple({ ...fan, value: { type: "*", left: "leader", right: { type: "/", left: "copy", right: 2 } } }), [0, 1].map((copy) => ({
    type: "formula", id: `fan${copy}`, leader: { of: "door2" }, follower: { of: `door${copy}` },
    value: { type: "*", left: "leader", right: { type: "/", left: copy, right: 2 } },
  })));
  const issues = new ModelIssues();
  assert.deepEqual(couple({ ...lift, leader: { of: "handle", copy: "first" } }, false, issues), []);
  assert.deepEqual(issues.errors.map(({ segments }) => segments), [["repeats", 0, "couplings", 0]]);
});

test("reads an immutable row of a hundred corners once and keeps mutable copies independent", () => {
  let reads: number = 0;
  const fixed = Object.freeze(Array.from({ length: 100 }, (_, x) => Object.freeze({ x, y: 0, z: 0 })));
  const points = new Proxy(fixed, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  });
  const { model } = expandModel({
    ...BASE,
    parts: [
      { id: "wire", shape: { type: "path", points, radius: 0.01 } },
      { id: "other", shape: { type: "path", points: [...fixed], radius: 0.01 } },
    ],
    repeats: [{ parts: ["wire", "other"], count: 10, spacing: 2, course: { type: "line", along: "y", align: "min" } }],
  }, none());
  assert.equal(model.parts.length, 20);
  const corners = (index: number) => {
    const { shape } = model.parts[index]!;
    assert.ok(shape.type === "path");
    return shape.points;
  };
  assert.equal(reads, 100);
  assert.equal(corners(0), corners(9));
  assert.notEqual(corners(10), corners(19));
  assert.deepEqual(corners(10), fixed);
});

/**
 * 1. Two colors go on in turn over three copies, and a part without any keeps its own.
 * 2. A color of a part that the repeat does not hold is told.
 */
test("copies take their colors in turn", (): void => {
  const issues = new ModelIssues();
  const { model } = expandModel({
    ...BASE, parts: [{ ...POST, color: "#ffffff" }, { ...POST, id: "rail", color: "#777777" }],
    repeats: [{
      parts: ["post", "rail"], count: 3, spacing: 2, course: { type: "line", along: "x", align: "min" },
      colors: { post: ["#110000", "#220000"], ghost: ["#330000"] },
    }],
  }, issues);
  assert.deepEqual(model.parts.map(({ color }) => color),
    ["#110000", "#220000", "#110000", "#777777", "#777777", "#777777"]);
  assert.deepEqual(issues.errors.map(({ segments }) => segments), [["repeats", 0, "colors", "ghost"]]);
});

/**
 * 1. A path through an assembly names this model's part first. The names after
 *    it are the assembly's own, even where one is also repeated here.
 * 2. The copy an anchor asks for holds for a path as for a plain name.
 * 3. A site's clear parts take every copy there is.
 */
test("renames only this model's own name in a path and takes the copy it asks for", (): void => {
  const { model } = expandModel({
    ...BASE,
    parts: [POST, { ...POST, id: "floor" }],
    sites: [
      { id: "far", at: { part: { path: ["post", "post"] }, copy: "last" } },
      { id: "clear", at: { part: "floor" }, cover: { clear: ["post", "floor"] } },
    ],
    repeats: [{ parts: ["post"], count: 3, spacing: 2, course: { type: "line", along: "x", align: "min" } }],
  }, none());
  assert.deepEqual(model.sites[0]!.at.part, { path: ["post-2", "post"] });
  assert.deepEqual(model.sites[1]!.cover, { clear: ["post-0", "post-1", "post-2", "floor"] });
});

/**
 * 1. A joint, a group of one mass and a fragment outside the repeat take every copy of a
 *    part that they name, though the part that is copied is declared last.
 * 2. The joint of a copy carries the part of its own copy and all copies of a part that
 *    another repeat makes.
 */
test("takes every copy of a part in a list of parts", (): void => {
  const line = { type: "line", along: "x", align: "min" } as const;
  const { model } = expandModel({
    ...BASE,
    parts: [{ ...POST, id: "floor" }, { ...POST, id: "slat" }, POST],
    joints: [{ id: "fold", kind: "hinge", at: { part: "floor" }, carries: ["floor", "post"], rides: null, travel: 90 }],
    fragments: [{ id: "bits", parts: ["post"] }],
    physics: { material: "wood", mass: 3, shares: [{ parts: ["post"], mass: 1 }] },
    repeats: [
      { parts: ["post"], count: 2, spacing: 2, course: line },
      {
        parts: ["slat"], count: 2, spacing: 2, course: line,
        joints: [{ id: "lid", kind: "hinge", at: { part: "slat" }, carries: ["slat", "post"], rides: null, travel: 90 }],
      },
    ],
  }, none());
  assert.deepEqual(model.joints.map(({ carries }) => carries), [
    ["floor", "post-0", "post-1"],
    ["slat-0", "post-0", "post-1"],
    ["slat-1", "post-0", "post-1"],
  ]);
  assert.deepEqual(model.fragments, [{ id: "bits", parts: ["post-0", "post-1"] }]);
  assert.deepEqual(model.physics?.shares, [{ parts: ["post-0", "post-1"], mass: 1 }]);
  assert.deepEqual(model.parts.map(({ id }) => id), ["floor", "slat-0", "slat-1", "post-0", "post-1"]);
  assert.deepEqual(model.partIndices, [0, 1, 1, 2, 2]);
});
