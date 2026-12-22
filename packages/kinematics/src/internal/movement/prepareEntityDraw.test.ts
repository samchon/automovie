import { vclose } from "@automovie/config";
import { AutoMovieGeometryKinematicsOperations as K } from "@automovie/geometry";
import type { IAutoMovieModel, IAutoMovieMotionEntityPlan, IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { prepareEntityDraw } from "./prepareEntityDraw";

test("one binding poses a hinge and its handle independently of world travel and read order", () => {
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const scale = { x: 1, y: 2, z: 1 };
  const frame = { translation: { x: 0, y: 0, z: 0 }, rotation, scale: { x: 1, y: 1, z: 1 } };
  const model: IAutoMovieModel = {
    id: "door", name: null, origin: "generated", skeleton: null, body: null, materials: [], asset: null,
    parts: ["leaf", "post"].map((id) => ({
      id, name: null, material: null, attachedBone: null,
      transform: { translation: { x: 1, y: 0, z: 0 }, rotation, scale },
      geometry: { type: "primitive", shape: { type: "box", width: 2, height: 1, depth: 0.1 } },
    })),
    affordances: [
      { id: "hinge", kind: "hinge", frame, extent: null, travel: 90, parts: ["leaf"] },
      { id: "pull", kind: "handle", rides: "hinge", extent: null,
        frame: { translation: { x: 2, y: 0, z: 0 }, rotation, scale: frame.scale } },
      { id: "postMark", kind: "surface", extent: null,
        frame: { translation: { x: 0, y: 1, z: 0 }, rotation, scale: frame.scale } },
    ],
  };
  const entity = K.entityFromModel(model);
  let bindings = 0, reads = 0;
  const plan: IAutoMovieMotionEntityPlan = {
    get entity() { ++bindings; return entity; },
    start: 0, end: 1, instants: [], cycles: [], rate: () => null,
    pose(t) {
      ++reads;
      const u = Math.max(0, Math.min(1, t));
      return { root: { position: { x: u, y: 0, z: 0 }, rotation }, links: {}, travels: { hinge: u * 90 } };
    },
  };
  for (const input of [
    plan,
    { ...plan, entity: { ...entity, bodies: [] } },
    { ...plan, entity: { ...entity, bodies: [], sites: [] } },
  ]) {
    const result = prepareEntityDraw(model, input);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const count = bindings;
    assert.deepEqual(result.value.drivenParts, ["leaf"]);
    assert.deepEqual(result.value.linkParts, ["post", "leaf"]);
    for (const t of [1, 0, 1]) {
      const sample = result.value.read(t);
      if (!sample.success) assert.fail(JSON.stringify(sample.errors));
      assert.ok(vclose(sample.value.root.position, { x: t, y: 0, z: 0 }));
      const leaf: IAutoMovieTransform = sample.value.parts[0]!.transform!;
      assert.ok(vclose(leaf.translation, { x: 1 - t, y: 0, z: -t }));
      assert.deepEqual(leaf.scale, scale);
      assert.ok(vclose(sample.value.affordances[1]!.frame.translation, { x: 2 * (1 - t), y: 0, z: -2 * t }));
      assert.ok(vclose(sample.value.affordances[2]!.frame.translation, { x: 0, y: 1, z: 0 }));
    }
    const held = result.value.read(Infinity);
    if (!held.success) assert.fail(JSON.stringify(held.errors));
    assert.ok(vclose(held.value.affordances[1]!.frame.translation, { x: 0, y: 0, z: -2 }));
    assert.equal(bindings, count);
  }
  assert.equal(reads, 12);
  const missing = prepareEntityDraw({ ...model, parts: [] }, plan);
  assert.ok(!missing.success);

  const missingCarrier = prepareEntityDraw(model, {
    ...plan,
    entity: {
      ...entity,
      bodies: [],
      sites: [],
      slots: [],
      rig: { ...entity.rig, bones: entity.rig.bones.filter((bone) => bone.bone !== "hinge") },
    },
  });
  assert.ok(!missingCarrier.success);

  const shiftedCarrier = prepareEntityDraw(model, {
    ...plan,
    entity: {
      ...entity,
      bodies: [],
      sites: [],
      slots: [],
      rig: {
        ...entity.rig,
        bones: entity.rig.bones.map((bone) =>
          bone.bone === "hinge"
            ? { ...bone, rest: { ...bone.rest, translation: { x: 1, y: 0, z: 0 } } }
            : bone,
        ),
      },
    },
  });
  assert.ok(!shiftedCarrier.success);

  const overRange = prepareEntityDraw(model, {
    ...plan,
    pose: () => ({ root: { position: { x: 0, y: 0, z: 0 }, rotation }, links: {}, travels: { hinge: 120 } }),
  });
  if (!overRange.success) assert.fail(JSON.stringify(overRange.errors));
  const jointFailure = overRange.value.read(1);
  assert.equal(jointFailure.success, false);
  assert.equal(jointFailure.errors[0]?.path, '$input.travels["hinge"]');
  assert.equal(jointFailure.errors[0]?.kind, "range");
  assert.equal(jointFailure.errors[0]?.value, 120);
  assert.deepEqual(jointFailure.errors[0]?.feasible, {
    kind: "range",
    minimum: 0,
    maximum: 90,
    unit: "degrees",
  });
});
