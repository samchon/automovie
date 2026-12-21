import { vclose } from "@automovie/config";
import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { Rigs } from "../performance/retainedRigs";
import { resolveFrame } from "./resolveFrame";

test("a bounded top projects the near and far edges once in its own axes", () => {
  const centre = { position: { x: 3, y: 1, z: 2 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
  let reads = 0;
  const locate = () => { ++reads; return { success: true, value: centre } as const; };
  function sample(z: number, share: number, depth?: number) {
    const root = { ...centre, position: { ...centre.position, z } };
    return resolveFrame({ id: "a", root, bones: null, frames: [] }, {
      type: "surfacePatch", of: { type: "site", entity: "box", site: "top" },
      placement: { type: "depth", from: { type: "root" }, share },
    }, locate, undefined, { depthAt: (id, site) => id === "box" && site === "top" ? depth : undefined });
  }
  for (const [z, share, expected] of [[0, 0, 1], [0, 1, 3], [5, 0.25, 2.5]] as const) {
    const frame = sample(z, share, 2);
    assert.ok(frame.success);
    assert.deepEqual(frame.value, { ...centre, position: { ...centre.position, z: expected } });
  }
  assert.equal(reads, 3);
  assert.equal(sample(0, 1).success, false);
  assert.equal(sample(0, 1.1, 2).success, false);
  assert.equal(reads, 3);
  assert.equal(sample(2, 0, 2).success, false);
});

test("a turn reads the common pivot once and rotates the origin and basis together", () => {
  const root = { position: { x: 1, y: 0, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const actor = { id: "a", root, bones: null, frames: [] };
  const from = { type: "site", site: "pivot" } as const;
  const to = { type: "offset", of: from, axes: "world",
    transform: { position: { x: 0, y: 2, z: 0 }, rotation: root.rotation } } as const;
  const target = { type: "turn", degrees: 90, from, to,
    of: { type: "world", transform: { ...root, position: { x: 1, y: 0, z: 4 } } } } as const;
  let reads = 0;
  const locate = () => { ++reads; return { success: true, value: root } as const; };
  const result = resolveFrame(actor, target, locate);
  assert.ok(result.success);
  assert.equal(reads, 1);
  // One quarter turn at metre scale, allowing trigonometric roundoff.
  assert.ok(vclose(result.value.position, { x: 2, y: 0, z: 3 }, 1e-14));
  assert.ok(vclose(result.value.rotation, { x: 0, y: Math.SQRT1_2, z: 0 }, 1e-14));
  assert.ok(result.value.rotation.w > 0);
  assert.deepEqual(resolveFrame(actor, structuredClone(target), locate), result);
  for (const degrees of [0, 90])
    assert.equal(resolveFrame(actor, { ...target, degrees, to: from }, locate).success, false);
  assert.equal(resolveFrame(actor, { ...target, degrees: Infinity }, locate).success, false);
});

test("a proportional link frame projects each component on its own rotated axis", () => {
  const root = { position: { x: 1, y: 0, z: 3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
  const actor: Reader.ISubject = {
    id: "a", root, motion: null, placement: null, bones: null, frames: [], clinical: null,
    polygon: null, velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null,
    surfaces: [], bindings: [],
  };
  const rigs: Rigs = new Map([["other", {
    sites: new Map(), parents: new Map(), measures: new Map([["forearm", 0.3]]),
  }]]);
  const goal = {
    type: "proportional", of: { type: "link", link: "hips" },
    x: { from: { type: "world", transform: { ...root, position: { x: 4, y: 2, z: 0 } } },
      person: "other", shares: { forearm: 2 }, metres: 0.4 },
    y: { metres: 0.7 }, yaw: 180, pitch: 0,
  } as const;
  const result = resolveFrame(actor, goal, (id, link) => {
    assert.equal(id, "a");
    assert.equal(link, "hips");
    return { success: true, value: root };
  }, rigs);
  assert.ok(result.success);
  assert.ok(vclose(result.value.position, { x: 3, y: 0.7, z: 3 }, 1e-14));
  assert.equal(Math.abs(result.value.rotation.w), 1);
  const missing = resolveFrame(actor, goal, () => ({ success: true, value: root }));
  assert.ok(!missing.success && missing.errors[0]?.kind === "reference");
});

test("round targets follow the collider offset in the prop axes", () => {
  const root = { position: { x: 1, y: 0, z: 3 }, rotation: { x: 0, y: 1, z: 0, w: 0 } };
  const actor = { id: "a", root, bones: null, frames: [] };
  const result = resolveFrame(actor, {
    type: "proportional", of: { type: "centre", entity: "ball" }, x: { radii: { ball: 2 } },
  }, () => ({ success: true, value: root }), undefined, {
    declarations: [], sites: new Map(), spheres: new Map([["ball", {
      radius: 0.25, centre: { x: 0.125, y: 0, z: 0 },
    }]]),
  });
  assert.ok(result.success);
  assert.deepEqual(result.value.position, { x: 0.375, y: 0, z: 3 });
});
