import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { EQUID_INPUTS } from "../../../executable/cases/internal/EQUID_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeHorse } from "./AutoMovieArchetypeHorse";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("the stirrup contact spans its own tread edge to edge", () => {
  for (const seed of [0, 3]) {
    const horse = requireArchetypeFixture(compiler.model.compile(
      AutoMovieArchetypeHorse.create({ ...EQUID_INPUTS.horse, tack: EQUID_INPUTS.equipment.saddle }, seed),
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

test("the barrel measures the stated girth once round and keeps its proportion", () => {
  const { girth } = EQUID_INPUTS.horse;
  const { barrelWidthRadius: across, barrelDepthRadius: along, torsoAcross, torsoAlong } = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypeHorse.create(EQUID_INPUTS.horse, 3)),
  ).model.dimensions;
  assert.ok(Math.abs(across! / along! - torsoAcross! / torsoAlong!) < 1e-12);
  // Even steps round a smooth closed curve sum up to its length to rounding.
  const steps: number = 256;
  let round: number = 0;
  for (let k: number = 0; k < steps; ++k) {
    const turn: number = (2 * Math.PI * k) / steps;
    round += Math.hypot(across! * Math.sin(turn), along! * Math.cos(turn)) * ((2 * Math.PI) / steps);
  }
  assert.ok(Math.abs(round - girth) < 1e-9, `${round} for ${girth}`);
});

test("reports independent invalid body and tack inputs", () => {
  const { saddle } = EQUID_INPUTS.equipment.saddle;
  const result = compiler.model.compile(AutoMovieArchetypeHorse.create({
    ...EQUID_INPUTS.horse, withersHeight: 0,
    tack: { saddle: { ...saddle, stirrupDrop: 0 } },
  }));
  const faults = requireDrawnFaults(result);
  for (const field of ["withersHeight", "tack.saddle.stirrupDrop"])
    assert.ok(faults.some(({ segments }) => segments.includes(field)), field);
});

test("declares measured ear bones and maps the trunk oval forward along local +Y", () => {
  const compiled = requireArchetypeFixture(compiler.model.compile(
    AutoMovieArchetypeHorse.create(EQUID_INPUTS.horse, 3),
  ));
  const entity = compiled.model.entity;
  assert.ok(entity);
  const { joints } = requireArchetypeFixture(compiler.model.prepare(compiled, { tables: [], sites: [] }));
  for (const id of ["leftEar", "rightEar"] as const) {
    assert.ok(compiled.model.parts.some((part) => part.id === id), id);
    const joint = joints.find((one) => one.id === id);
    assert.ok(joint, id);
    assert.equal(joint.parent, "head");
    assert.equal(joint.kind, "ball");
    // Flat back and flat ahead across the head's own line, 90 degrees either way
    // of it, from an ear that leans some 36 degrees ahead of that line.
    const range = joint.axes.find(({ channel }) => channel === "flexion")?.range;
    assert.ok(range, id);
    const [back, ahead] = range;
    assert.ok(back < -126 && back > -136, `${id} back to ${back}`);
    assert.ok(ahead > 54 && ahead < 64, `${id} ahead to ${ahead}`);
  }
  assert.equal(entity.root.id, "trunk");
  const { rotation } = entity.root.frame;
  const forward = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
  const localZ = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 });
  assert.ok(Math.abs(forward.x) <= 1e-9 && Math.abs(forward.y) <= 1e-9 && Math.abs(forward.z - 1) <= 1e-9);
  assert.ok(Math.abs(localZ.x) <= 1e-9 && Math.abs(localZ.y + 1) <= 1e-9 && Math.abs(localZ.z) <= 1e-9);
});
