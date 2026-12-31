import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieRigJoint, IAutoMovieRigLink } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanPolygonContacts } from "./humanPolygonContacts";

const input: humanPolygonContacts.IInput = {
  partIds: ["foot", "midfoot", "toe", "leg", "hand", "loose"],
  segments: [
    { bone: "foot", shapes: ["midfoot.0", "midfoot.1"] },
    { bone: "toes", shapes: ["toe.0"] },
    { bone: "leg", shapes: ["capsule"] },
    { bone: "hand", shapes: ["palm"] },
  ],
  pairs: [["foot", "toes"], ["leg", "foot"], ["hand", "toes"], ["toes", "foot"]],
};

test("contact exclusions cover each carried pair once and leave unowned meshes eligible", () => {
  const result = humanPolygonContacts(input);
  assert.ok(result.success);
  assert.ok(result.value.give > 0);
  assert.equal(result.value.give, 0.01);
  assert.deepEqual(result.value.exclusions, [
    ["foot", "midfoot"], ["foot", "toe"], ["foot", "leg"],
    ["midfoot", "toe"], ["midfoot", "leg"], ["toe", "hand"],
  ]);
});

test("a second carrier or repeated emitted id makes the contact binding ambiguous", () => {
  const result = humanPolygonContacts({
    ...input, partIds: [...input.partIds, "leg"],
    segments: [...input.segments, { bone: "other", shapes: ["midfoot.2"] }],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [
    ["segments", 4, "shapes", 0, "id"], ["partIds", 6],
  ]);
});

test("the rig of a person gives its neighbours across a link without solids, and the parts that lie in each other", (): void => {
  const link = (id: string, radius: number): IAutoMovieRigLink => ({
    id, mass: null,
    solids: radius > 0
      ? [{ id: `${id}/${id}.0`, kind: "sphere", material: "skin", radius, transform: { position: { x: 0, y: 0, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() } }]
      : [],
  });
  const joint = (parent: string, child: string, x: number, y: number): IAutoMovieRigJoint => ({
    id: child, parent, child, frame: { position: { x, y, z: 0 }, rotation: AutoMovieGeometryQuaternion.identity() }, motion: { type: "axes", axes: [] },
  });
  // The arm hangs on the girdle, which has no solid, and reaches back into the hips.
  const profile = {
    links: [link("hips", 0.2), link("chest", 0.1), link("leftShoulder", 0), link("leftUpperArm", 0.1), link("head", 0.1)],
    joints: [
      joint("hips", "chest", 0, 0.5), joint("chest", "leftShoulder", 0.1, 0),
      joint("leftShoulder", "leftUpperArm", 0.1, -0.4), joint("chest", "head", 0, 0.5),
    ],
  };
  const read = humanPolygonContacts.input(profile, ["hips"]);
  assert.deepEqual(read.segments, ["hips", "chest", "leftUpperArm", "head"].map((bone) => ({ bone, shapes: [`${bone}.0`] })));
  assert.deepEqual(read.pairs, [["hips", "chest"], ["chest", "leftUpperArm"], ["chest", "head"], ["hips", "leftUpperArm"]]);
  // The order in which a rig names its links and joints says nothing about the body.
  const turned = humanPolygonContacts.input({ links: [...profile.links].reverse(), joints: [...profile.joints].reverse() }, ["hips"]);
  const names = (pairs: readonly (readonly [string, string])[]): string[] => pairs.map((pair) => [...pair].sort().join("/")).sort();
  assert.deepEqual(names(turned.pairs), names(read.pairs));

  // A missing parent and a circle are both named.
  const broken = humanPolygonContacts({ ...humanPolygonContacts.input({
    links: profile.links,
    joints: [joint("nobody", "chest", 0, 0.5), joint("head", "leftUpperArm", 0, 0), joint("leftUpperArm", "head", 0, 0)],
  }, ["hips"]) });
  assert.ok(!broken.success);
  assert.deepEqual(broken.errors.slice(0, 2).map(({ segments, value }) => [segments, value]), [
    [["joints", 0, "parent"], "nobody"], [["joints", 1, "parent"], "leftUpperArm"],
  ]);
});
