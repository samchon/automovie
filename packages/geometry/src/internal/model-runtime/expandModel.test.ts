import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelInput } from "./IModelInput";
import { expandModel } from "./expandModel";

const BASE: IModelInput = {
  id: "row", family: "row", name: "row", stands: false, dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [], connections: [], sites: [], joints: [], materials: [], images: [], fragments: [], lines: [], physics: null,
};
const POST = { id: "post", shape: { type: "box", width: 1, height: 1, depth: 1 } } as const;
const ACROSS = { x: 1, y: 0, z: 0 };

/**
 * 1. A strap names the part it goes round in `round`, and each copy goes round
 *    its own post.
 * 2. A seat's footrests name sites of the same copy.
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
      sites: [
        { id: "seat", kind: "seat", at: { part: "post" }, footrests: { left: "rest", right: "floor" } },
        { id: "rest", kind: "ledge", at: { part: "post" } },
      ],
    }],
  }, new Set());
  const straps = model.parts.filter(({ id }) => id.startsWith("strap"));
  assert.deepEqual(straps.map(({ shape }) => shape.type === "strap" && [shape.round, shape.plane.part, shape.to.part]),
    [["post-0", "post-0", "post-0"], ["post-1", "post-1", "post-1"]]);
  assert.deepEqual(model.sites.filter(({ footrests }) => footrests).map(({ id, footrests }) => [id, footrests]),
    [["seat0", { left: "rest0", right: "floor" }], ["seat1", { left: "rest1", right: "floor" }]]);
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
      { id: "far", kind: "surface", at: { part: { path: ["post", "post"] }, copy: "last" } },
      { id: "clear", kind: "surface", at: { part: "floor" }, cover: { clear: ["post", "floor"] } },
    ],
    repeats: [{ parts: ["post"], count: 3, spacing: 2, course: { type: "line", along: "x", align: "min" } }],
  }, new Set());
  assert.deepEqual(model.sites[0]!.at.part, { path: ["post-2", "post"] });
  assert.deepEqual(model.sites[1]!.cover, { clear: ["post-0", "post-1", "post-2", "floor"] });
});
