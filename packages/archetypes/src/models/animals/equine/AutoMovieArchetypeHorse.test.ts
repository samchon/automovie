import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "./AutoMovieArchetypeHorse";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("the stirrup contact spans its own tread edge to edge", () => {
  for (const seed of [0, 3]) {
    const horse = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.horse, ...EQUID_INPUTS.equipment.saddle }, seed),
    ));
    const reader = requireArchetypeFixture(compiler.model.prepare(horse, {
      tables: ["site", "extent"], sites: ["leftStirrup", "rightStirrup"],
    }));
    for (const side of ["left", "right"]) {
      const id = `${side}Stirrup`;
      const part = `stirrup-${side}`;
      assert.equal(horse.model.affordances.find((site) => site.id === id)?.materialPart, part);
      const point = (u: number, v: number) => requireArchetypeFixture(reader.read({
        type: "site", id, state: {}, u, v,
        placement: {
          translation: { x: 0, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      })).frame.translation;
      for (const [axis, a, b] of [
        ["x", point(0, 0.5), point(1, 0.5)],
        ["z", point(0.5, 0), point(0.5, 1)],
      ] as const) {
        const { min, max } = requireArchetypeFixture(reader.read({
          type: "extent", state: {}, parts: [part], along: { x: 0, y: 0, z: 0, [axis]: 1 },
        }));
        assert.ok(max > min);
        assert.ok(Math.abs(Math.min(a[axis], b[axis]) - min) <= 1e-9);
        assert.ok(Math.abs(Math.max(a[axis], b[axis]) - max) <= 1e-9);
      }
    }
  }
});

test("reports independent invalid body and tack inputs", () => {
  const result = compiler.model.compile(AutoMovieArchetypeHorse.create({
    ...EQUID_INPUTS.horse, ...EQUID_INPUTS.equipment.saddle,
    withersHeight: 0, stirrupDrop: 0,
  }));
  const faults = requireDrawnFaults(result);
  for (const field of ["withersHeight", "stirrupDrop"])
    assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
});

test("declares measured ear bones and maps the trunk oval forward along local +Y", () => {
  const compiled = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeHorse.create(EQUID_INPUTS.horse, 3),
  ));
  const entity = compiled.model.entity;
  assert.ok(entity);
  const bones = new Map(entity.rig.bones.map((bone) => [bone.bone, bone]));
  for (const id of ["leftEar", "rightEar"] as const) {
    assert.ok(compiled.model.parts.some((part) => part.id === id), id);
    const bone = bones.get(id);
    assert.ok(bone, id);
    assert.equal(bone.parent, "head");
    assert.equal(bone.joint.type, "spherical");
    // Flat back and flat ahead across the head's own line, 90 degrees either way
    // of it, from an ear that leans some 36 degrees ahead of that line.
    const { limit } = bone.joint;
    assert.ok(limit.type === "clinical", id);
    const { flexion } = limit.constraint;
    assert.ok(flexion !== undefined && flexion !== null, id);
    assert.ok(flexion.min < -126 && flexion.min > -136, `${id} back to ${flexion.min}`);
    assert.ok(flexion.max > 54 && flexion.max < 64, `${id} ahead to ${flexion.max}`);
  }
  const trunk = bones.get("trunk");
  assert.ok(trunk);
  const forward = AutoMovieGeometryQuaternion.rotateVector(trunk.rest.rotation, { x: 0, y: 1, z: 0 });
  const localZ = AutoMovieGeometryQuaternion.rotateVector(trunk.rest.rotation, { x: 0, y: 0, z: 1 });
  assert.ok(Math.abs(forward.x) <= 1e-9 && Math.abs(forward.y) <= 1e-9 && Math.abs(forward.z - 1) <= 1e-9);
  assert.ok(Math.abs(localZ.x) <= 1e-9 && Math.abs(localZ.y + 1) <= 1e-9 && Math.abs(localZ.z) <= 1e-9);
});
