import { AutoMovieGeometryBoneIndex as Index } from "@automovie/geometry";
import type {
  IAutoMovieCompilerModel,
  IAutoMovieMotionIndexedCloth,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { retainedRigs, type IRig } from "../performance/retainedRigs";
import { prepareMaterials } from "./prepareMaterials";
import { resolveMaterial } from "./resolveMaterial";

test("followed cloth keeps the moving world pin, signed load, ordered rim and interpolated garment after binding", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const rotation = { ...zero, w: 1 };
  const frame = { position: zero, rotation };
  const reads: number[] = [];
  const reader: Reader = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 0.5 }, ({ filmSecond }) => {
    reads.push(filmSecond);
    const bones: IAutoMovieResolvedBone[] = [];
    bones[Index.rightHand] = { bone: "rightHand", localRotation: rotation,
      worldPosition: { ...zero, y: 1 }, worldRotation: rotation };
    return { success: true, value: {
      filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [],
      performers: [{ id: "wearer", root: { position: { ...zero, x: -filmSecond }, rotation }, bones,
        placement: null, frames: [], polygon: null, motion: null, clinical: null, velocity: null,
        angularVelocity: null, surfaces: [], bindings: [], travel: [], limbs: [], layers: [], coverage: null }],
    } };
  });
  const cloth: IAutoMovieMotionIndexedCloth = {
    type: "indexed-cloth", version: 1, units: "meter", id: "panel",
    rest: [0, 1, 0, 1, 1, 0, 0, 0, 0], indices: [0, 1, 2], mass: [1, 1, 1], rims: { edge: 0 },
    solver: { fixedStepDuration: 0.25, gravity: zero, drag: 0, iterations: 4,
      referenceSpeed: 1, maxSteps: 2, stretchCompliance: 0.001 },
    anchors: [{ id: "corner", particle: 0, position: null,
      binding: { kind: "actor-bone", actor: "wearer", bone: "rightHand", offset: zero } }],
    states: [], colliders: [], wind: null, selfCollision: false,
  };
  const prop = { id: "cape", points: {}, frame, soft: { type: "clothFollow" as const, wearer: "wearer", cloth } };
  const result = prepareMaterials(reader, [prop], ["wearer"]);
  assert.ok(result.success);
  const solved = result.value;
  const garment = solved.garment({ subject: "cape", item: "cape", cut: "cut", material: "wool" });
  assert.ok(garment.success);
  assert.equal(garment.value.sample(0.5)!.surface.mesh.positions[0], -0.5);
  assert.equal(garment.value.sample(0.125)!.surface.mesh.positions[0], -0.125);
  assert.equal(garment.value.sample(0.125)!.support, "wearer");
  assert.equal(solved.softRim("cape", "edge", { filmSecond: 0.25 }).value?.[0]?.x, -0.25);
  assert.ok(solved.softLoad("cape", "wearer", "right", { filmSecond: 0.25 }).value!.x > 0);
  assert.equal(solved.soft("cape", { filmSecond: 0 }).value?.[1], 1);
  assert.equal(solved.soft("cape", { filmSecond: 0.5, side: "right" }).success, false);
  assert.deepEqual(reads, [0, 0.25, 0.5]);
  const effect = solved.read({ filmSecond: 0.125 }).value!.effects[0]!;
  assert.ok(effect.type === "cloth" && effect.surface.mesh.positions[0] === -0.125);
  const missing = prepareMaterials(reader, [prop], ["wearer"], undefined, new Set(["wearer"]));
  assert.ok(!missing.success && missing.value?.soft("cape", { filmSecond: 0 }).success === false);
  const unrelated = prepareMaterials(reader, [prop], ["wearer"], undefined, new Set(["other"]));
  assert.ok(unrelated.success && unrelated.value.soft("cape", { filmSecond: 0 }).success);
  cloth.solver.maxSteps = 1;
  const refused = prepareMaterials(reader, [prop], ["wearer"]);
  assert.ok(!refused.success && refused.value?.read({ filmSecond: 0.25 }).success);
  assert.equal(refused.value.soft("cape", { filmSecond: 0 }).success, false);
});

test("node-bound multi-anchor cloth caches prop reads per step and surfaces underlying compiler findings", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const rotation = { ...zero, w: 1 };
  const frame = { position: zero, rotation };
  const cloth: IAutoMovieMotionIndexedCloth = {
    type: "indexed-cloth", version: 1, units: "meter", id: "flag",
    rest: [0, 0, 0, 0, 1, 0, 1, 0, 0], indices: [0, 1, 2], mass: [1, 1, 1], rims: {},
    solver: {
      fixedStepDuration: 0.25, gravity: zero, drag: 0, iterations: 2,
      referenceSpeed: 1, maxSteps: 2, stretchCompliance: 0.001,
    },
    anchors: [
      { id: "bottom", particle: 0, position: null, binding: { kind: "node", node: "staff", offset: zero } },
      { id: "top", particle: 1, position: null, binding: { kind: "node", node: "staff", offset: { x: 0, y: 1, z: 0 } } },
    ],
    states: [], colliders: [], wind: null, selfCollision: false,
  };
  const prop = { id: "flag", points: {}, frame, soft: cloth };

  const propCalls: number[] = [];
  const baseReader = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 0.5 }, ({ filmSecond }) => ({
    success: true,
    value: {
      filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [], performers: [],
    },
  }));
  const cachedReader: Reader = {
    ...baseReader,
    prop(_id, instant) {
      propCalls.push(instant.filmSecond);
      return { success: true, value: { position: { x: instant.filmSecond, y: 0, z: 0 }, rotation } };
    },
  };
  const ok = prepareMaterials(cachedReader, [prop], []);
  assert.ok(ok.success);
  assert.deepEqual(propCalls, [0, 0.25, 0.5]);

  const underlying = {
    domain: "compiler" as const,
    severity: "error" as const,
    producer: "motion.fit",
    kind: "reach" as const,
    path: "$.rightArm.point",
    segments: ["rightArm", "point"] as const,
    value: 1.2,
    expected: "at most one millimetre of endpoint error",
    reason: "The fitted limb misses its target.",
    fix: "Provide at most one millimetre of endpoint error.",
    sources: [],
    iterations: [],
  };
  const failingReader: Reader = {
    ...baseReader,
    prop(id, instant) {
      if (instant.filmSecond > 0) return {
        success: false,
        value: null,
        errors: [{
          domain: "motion",
          severity: "error",
          kind: "participant",
          performer: id,
          act: "prop",
          instance: 1,
          axis: "prop",
          path: "",
          segments: ["prop"],
          value: id,
          feasible: null,
          expected: "an available prop frame",
          reason: "The prop frame failed to pose.",
          fix: "Resolve the underlying limb failure.",
          sources: [],
          iterations: [],
          source: underlying,
        }],
      };
      return { success: true, value: frame };
    },
  };
  const failed = prepareMaterials(failingReader, [prop], []);
  assert.equal(failed.success, false);
  assert.equal(failed.errors[0]?.producer, "motion.fit");
  assert.equal(failed.errors[0]?.kind, "reach");
});

test("a cloth hung from a prop's sites follows each site and refuses an unknown one", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const rotation = { ...zero, w: 1 };
  const frame = { position: zero, rotation };
  const cloth: IAutoMovieMotionIndexedCloth = {
    type: "indexed-cloth", version: 1, units: "meter", id: "curtain",
    rest: [0, 1, 0, 1, 1, 0, 0, 0, 0], indices: [0, 1, 2], mass: [1, 1, 1], rims: {},
    solver: {
      fixedStepDuration: 0.25, gravity: zero, drag: 0, iterations: 2,
      referenceSpeed: 1, maxSteps: 2, stretchCompliance: 0.001,
    },
    anchors: [
      { id: "leading", particle: 0, position: null, binding: { kind: "site", prop: "rod", site: "ringA" } },
      { id: "outer", particle: 1, position: null, binding: { kind: "site", prop: "rod", site: "ringB" } },
    ],
    states: [], colliders: [], wind: null, selfCollision: false,
  };
  const prop = { id: "curtain", points: {}, frame, soft: cloth };
  const base = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 0.5 }, ({ filmSecond }) => ({
    success: true,
    value: { filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [], performers: [] },
  }));
  // The rod stands still while its leading ring slides, so no root frame could carry the cloth.
  const reader: Reader = {
    ...base,
    prop(id, instant, site) {
      assert.equal(id, "rod");
      if (site === "ringA") return { success: true, value: { position: { x: instant.filmSecond, y: 1, z: 0 }, rotation } };
      if (site === "ringB") return { success: true, value: { position: { x: 1, y: 1, z: 0 }, rotation } };
      return base.prop(id, instant, site);
    },
  };
  const hung = prepareMaterials(reader, [prop], []);
  assert.ok(hung.success, JSON.stringify(hung.success ? null : hung.errors));
  assert.deepEqual([...hung.value.soft("curtain", { filmSecond: 0.5 }).value!].slice(0, 6), [0.5, 1, 0, 1, 1, 0]);
  const torn = prepareMaterials(reader, [{ ...prop, soft: { ...cloth, anchors: [
    { id: "leading", particle: 0, position: null, binding: { kind: "site", prop: "rod", site: "ringC" } },
  ] } }], []);
  assert.equal(torn.success, false);
  const stopped = prepareMaterials(reader, [prop], [], undefined, new Set(["rod"]));
  assert.equal(stopped.success, false);
});

test("a prop that asks its parts to give way is refused at that field and leaves the others playing", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const frame = { position: zero, rotation: { ...zero, w: 1 } };
  const base = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 0.5 }, ({ filmSecond }) => ({
    success: true,
    value: { filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [], performers: [] },
  }));
  const chair = { id: "chair", points: {}, frame };
  const result = prepareMaterials(base, [chair, { id: "bag", points: {}, frame, yields: true }], []);
  assert.ok(!result.success);
  assert.equal(result.errors.length, 1);
  assert.deepEqual(result.errors[0]!.segments, ["props", 1, "yields"]);
  assert.ok(result.value?.read({ filmSecond: 0.25 }).success);
  assert.ok(prepareMaterials(base, [chair], []).success);
});

test("resolveMaterial admits separately named staff and flag models with matching flag geometry and refuses mismatches", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const rotation = { ...zero, w: 1 };
  const frame = { position: zero, rotation };
  const reader = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 1 }, ({ filmSecond }) => ({
    success: true,
    value: { filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [], performers: [] },
  }));
  const flagDims = { width: 0.6, length: 0.95, thickness: 0.00035, arealMass: 0.105, staffLength: 1.6, staffDiameter: 0.026 };
  const otherDims = { ...flagDims, staffLength: 2.0 };
  const panelFrame = { translation: { x: 0, y: 1.0, z: 0 }, rotation, scale: { x: 1, y: 1, z: 1 } };
  const model: Pick<IAutoMovieCompilerModel, "product"> = {
    product(source: { id: string }, req: { type: string }) {
      if (req.type === "dimensions")
        return { success: true, value: source.id === "wrong-staff" ? otherDims : flagDims };
      if (req.type === "features")
        return { success: true, value: [{ partId: "panel", frame: panelFrame }] };
      return { success: false, value: null, errors: [] };
    },
  } as unknown as Pick<IAutoMovieCompilerModel, "product">;
  const textile = {
    type: "textile" as const,
    columns: 3,
    rows: 3,
    friction: 0.4,
    staff: "staff",
    solver: {
      fixedStepDuration: 1 / 120, referenceSpeed: 1, maxSteps: 120,
      gravity: { x: 0, y: -9.80665, z: 0 }, drag: 1, iterations: 4,
      stiffness: { structural: 0.95, shear: 0.7, bend: 0.12 },
      compliance: { structural: 1e-6, shear: 1.5e-5, bend: 6e-4 },
    },
  };
  const flagProp = { id: "flag", points: {}, frame, subject: { type: "reference" as const, target: "model" as const, id: "flag" }, soft: textile };
  const matchingStaff = { id: "staff", points: {}, frame, subject: { type: "reference" as const, target: "model" as const, id: "staff" } };
  const mismatchedStaff = { id: "staff", points: {}, frame, subject: { type: "reference" as const, target: "model" as const, id: "wrong-staff" } };
  const source = { model, selection: { target: "performance" as const, id: "scene", scope: [] } };
  const admitted = resolveMaterial(reader, [matchingStaff, flagProp], flagProp, textile, ["props", 1, "soft"], source);
  assert.equal(admitted.success, true, JSON.stringify(admitted));
  const refused = resolveMaterial(reader, [mismatchedStaff, flagProp], flagProp, textile, ["props", 1, "soft"], source);
  assert.equal(refused.success, false);
});

test("a soft line keeps its radius from other bodies and a flat one half its thickness", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const frame = { position: zero, rotation: { ...zero, w: 1 } };
  const reader = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 1 }, ({ filmSecond }) => ({
    success: true,
    value: { filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [], performers: [] },
  }));
  const section = { width: 0.04, thickness: 0.002, across: { x: 1, y: 0, z: 0 } };
  const cord = {
    type: "cord" as const, owner: "pole", span: "strap", links: 4, mass: 0.05, friction: 0.4,
    solver: {
      fixedStepDuration: 1 / 120, referenceSpeed: 1, maxSteps: 120,
      gravity: { x: 0, y: -9.80665, z: 0 }, drag: 1, iterations: 4,
      stiffness: { structural: 0.95, shear: 0.7, bend: 0.12 },
      compliance: { structural: 1e-6, shear: 1.5e-5, bend: 6e-4 },
    },
  };
  const pole = { id: "pole", points: {}, frame, subject: { type: "reference" as const, target: "model" as const, id: "pole" } };
  const strap = { id: "strap", points: {}, frame, soft: cord };
  for (const [radius, flat, thickness] of [[0.003, null, 0.003], [null, section, 0.001], [null, null, null]] as const) {
    const model = { product: () => ({ success: true, value: [{
      id: "strap", length: 1.1, radius, section: flat,
      from: { type: "part", part: null, at: zero }, to: { type: "part", part: null, at: { x: 1, y: 0, z: 0 } },
    }] }) } as unknown as Pick<IAutoMovieCompilerModel, "product">;
    const found = resolveMaterial(reader, [pole, strap], strap, cord, ["props", 1, "soft"],
      { model, selection: { target: "performance", id: "scene", scope: [] } });
    if (thickness === null) {
      assert.equal(found.success, false);
      continue;
    }
    assert.ok(found.success, JSON.stringify(found));
    assert.ok(found.value.domain.type === "lattice");
    assert.equal(found.value.domain.contact?.thickness, thickness);
  }
});

test("timed material grips register moving hand anchors, hold during [start, end), release outside, and report softLoad", () => {
  const zero = { x: 0, y: 0, z: 0 };
  const rotation = { ...zero, w: 1 };
  const frame = { position: zero, rotation };
  const gripOffset = { x: 0, y: 0.05, z: 0 };
  const reads: number[] = [];
  const reader: Reader = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], interactions: [], simulations: [],
    contacts: [{
      performer: "actor",
      action: "pull",
      part: "rightHand",
      kind: "grip",
      counterpart: "cord",
      start: 0.25,
      end: 0.75,
      support: { kind: "prop", subject: "cord", materialParticle: 0, carries: false },
    }],
  }, { start: 0, end: 1 }, ({ filmSecond }) => {
    reads.push(filmSecond);
    const bones: IAutoMovieResolvedBone[] = [];
    bones[Index.rightHand] = {
      bone: "rightHand",
      localRotation: rotation,
      worldPosition: { x: -(filmSecond - 0.25), y: 0.95, z: 0 },
      worldRotation: rotation,
    };
    return {
      success: true,
      value: {
        filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [],
        performers: [{
          id: "actor", root: frame, bones, placement: null, frames: [], polygon: null,
          motion: null, clinical: null, velocity: null, angularVelocity: null,
          surfaces: [], bindings: [], travel: [], limbs: [], layers: [], coverage: null,
        }],
      },
    };
  });
  const rig: IRig = {
    parents: new Map([["rightHand", null]]),
    sites: new Map([["gripRight", { bone: "rightHand", frame: { position: gripOffset, rotation } }]]),
  };
  Object.defineProperty(reader, retainedRigs, { value: new Map([["actor", rig]]) });

  const cord: IAutoMovieMotionIndexedCloth = {
    type: "indexed-cloth", version: 1, units: "meter", id: "cord",
    rest: [0, 1, 0, 1, 1, 0, 0, 0, 0], indices: [0, 1, 2], mass: [1, 1, 1], rims: {},
    solver: {
      fixedStepDuration: 0.25, gravity: zero, drag: 0, iterations: 4,
      referenceSpeed: 1, maxSteps: 4, stretchCompliance: 0.001,
    },
    anchors: [{ id: "far", particle: 1, position: null }],
    states: [], colliders: [], wind: null, selfCollision: false,
  };
  const prop = { id: "cord", points: {}, frame, soft: cord };
  const result = prepareMaterials(reader, [prop], ["actor"]);
  assert.ok(result.success, JSON.stringify(result.success ? null : result.errors));
  const solved = result.value;

  // Before grip start (t = 0): particle 0 stays at rest (released), reader not sampled.
  assert.equal(solved.soft("cord", { filmSecond: 0 }).value?.[0], 0);
  assert.equal(solved.soft("cord", { filmSecond: 0 }).value?.[1], 1);
  // During grip [0.25, 0.75): particle 0 follows rightHand + gripOffset (y = 0.95 + 0.05 = 1.0, x = -(filmSecond - 0.25)).
  assert.equal(solved.soft("cord", { filmSecond: 0.5 }).value?.[0], -0.25);
  assert.equal(solved.soft("cord", { filmSecond: 0.5 }).value?.[1], 1);
  // Hand receives non-zero positive-X reaction load while stretching away from the fixed anchor at particle 1.
  const load = solved.softLoad("cord", "actor", "right", { filmSecond: 0.5 });
  assert.ok(load.success);
  assert.ok(load.value.x > 0);
  // Only active grip steps [0.25, 0.5] required pose reads (0, 0.75, 1.0 were released).
  assert.deepEqual(reads, [0.25, 0.5]);
  // After release at t = 0.75: particle 0 is released and recoils toward rest rather than following the hand to -0.5.
  const atRelease = solved.soft("cord", { filmSecond: 0.75 }).value!;
  assert.ok(atRelease[0]! > -0.25);
});
