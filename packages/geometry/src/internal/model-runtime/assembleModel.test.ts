import { nclose, ulps, vclose } from "@automovie/config";
import type {
  IAutoMovieModelCavityRequest,
  IAutoMovieModelCoupling,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieModelRig,
  IAutoMovieModelShape,
  IAutoMovieModelSubstance,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMovieRigCouplingSum,
  IAutoMovieRigJointMotion,
  IAutoMovieSuppliedEntity,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometryModel } from "../../model/AutoMovieGeometryModel";

import { modelForms } from "../model-form/modelForms";
import { modelPartMatrices } from "../model-parts/modelPartMatrices";
import { validateModel } from "../model-validation/validateModel";
import { identity } from "../rigid-transforms/transform/identity";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { cross, dot, length, subtract } from "../vectors/vector3";
import { rotateVector } from "../rotation/quaternion";
import { assembleTestModel } from "../test/model/assembleTestModel";
import type { IModelInput } from "./IModelInput";
import type { IModelRecord } from "./IModelRecord";
import { admitModelAsset } from "./admitModelAsset";
import { assembleModel } from "./assembleModel";
import { arcStation } from "./arcStation";
import { intersectInsetPlanes } from "./intersectInsetPlanes";
import { makeBends } from "./makeBends";
import { modelAttempt } from "./modelAttempt";
import { modelKey } from "./modelKey";
import { modelProduct } from "./modelProduct";
import { modelResult } from "./modelResult";
import { mountFrame } from "./mountFrame";
import { modelReader } from "./modelReader";
import { compilePartLine } from "../part-model/compilePartLine";
import { finalizePartLine } from "../part-model/finalizePartLine";
import { resolvePartCouplings } from "../part-model/resolvePartCouplings";
import { stateAssemblyCoupling } from "../part-model/stateAssemblyCoupling";
import { stateAssemblyRig } from "../part-model/stateAssemblyRig";
import { nestStatedRig } from "./nestStatedRig";
import { scopeSkinRig } from "./scopeSkinRig";
import { prepareInsetPlanes } from "./prepareInsetPlanes";
import { suppliedJoint } from "./suppliedJoint";
import { suppliedModel } from "./suppliedModel";
import { convexCell } from "../model-form/convexCell";

const panel: IModelInput = {
  id: "panel", family: "door", name: "door", stands: false, dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [{ id: "leaf", shape: { type: "box", width: 2, depth: 1, height: 3 } }],
  connections: [{ parent: { part: null }, child: { part: "leaf", align: { x: "min" } } }],
  sites: [{ id: "pull", at: { part: "leaf", align: { x: "max" } } }],
  joints: [{ id: "hinge", kind: "hinge", at: { part: null }, carries: ["leaf"], travel: 90 }],
  materials: [], images: [], fragments: [], lines: [], physics: { mass: 12, material: "wood" },
};

/** A drawn post in the frame of the model, to name as its root. */
const POST: IModelInput["parts"][number] = { id: "post", drawn: true, shape: { type: "sphere", radius: 0.1 } };

function compile(input: IModelInput): IModelRecord {
  return assembleTestModel(input);
}

/** A follower at a fixed ratio to its leader. */
const geared = (follower: string, leader: string, ratio: number): IAutoMovieModelCoupling => ({
  type: "sum", id: `${follower}-gear`, range: { least: 0, most: 0 },
  terms: [{ coordinate: { of: follower }, factor: 1 }, { coordinate: { of: leader }, factor: -ratio }],
});

test("a hanging pole declared before its panel raises both while a later connection verifies closure", (): void => {
  const fixture: IModelInput = { ...panel, joints: [], sites: [],
    unknowns: [{ id: "top", min: 0, max: 10 }],
    equations: [{ type: "on", of: { part: "pole", align: { y: "min" } }, plane: { part: null } }],
    parts: [{ id: "pole", shape: { type: "cylinder", height: 3, radius: 0.1 } }, ...panel.parts],
    connections: [
      { parent: { part: null, moves: [{ by: "top", slide: { x: 0, y: 1, z: 0 } }] },
        child: { part: "leaf", align: { y: "max" } } },
      { parent: { part: "leaf", align: { y: "max" } }, child: { part: "pole", align: { y: "max" } } },
      { parent: { part: null }, child: { part: "pole", align: { y: "min" } } },
    ],
  };
  for (const part of compile(fixture).model.parts) assert.ok(nclose(part.transform!.translation.y, 1.5, 1e-14));
  for (const parent of [{ part: null, offset: { y: 0.01 } }, { part: null, turn: { z: 5 } }]) {
    const result = modelAttempt("model.assembly", () => compile({ ...fixture, connections: [
      ...fixture.connections.slice(0, 2), { parent, child: fixture.connections[2]!.child },
    ] }));
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.segments, ["connections", 2]);
  }
});

test("a drawn rail retains unequal span boundaries and carries its bank into distance stations", (): void => {
  const track: IModelInput = { ...panel, joints: [], connections: [], physics: null,
    parts: [{ id: "rail", drawn: true, shape: { type: "extrusion",
      outer: [{ x: -0.1, y: -0.2 }, { x: 0.1, y: -0.2 }, { x: 0.1, y: 0.2 }, { x: -0.1, y: 0.2 }],
      course: { segments: 2, along: { join: "straight", tilt: [0, 90, 0],
        points: [0, 1, 5].map((z) => ({ x: 0, y: 0, z })) } } } }],
    sites: [{ id: "turn", at: { part: "rail", station: { distance: 1 } } }],
  };
  const record = compile(track);
  const zs = record.model.parts.flatMap(({ geometry }) => {
    assert.ok(geometry.type === "mesh");
    return [...geometry.mesh.positions].filter((_, i) => i % 3 === 2);
  });
  assert.deepEqual([...new Set(zs)].sort((a, b) => a - b), [0, 0.5, 1, 3, 5]);
  assert.equal(record.model.properties, null);
  const { translation, rotation } = record.model.affordances[0]!.frame;
  assert.equal(translation.z, 1);
  assert.ok(Math.abs(rotateVector(rotation, { x: 1, y: 0, z: 0 }).z - 1) < 1e-12);
  assert.ok(Math.abs(rotateVector(rotation, { x: 0, y: 1, z: 0 }).x + 1) < 1e-12);
  assert.throws(() => compile({ ...track, sites: [
    { id: "end", at: { part: "rail", station: { distance: 6 } } },
  ] }));
});

test("a bent handle takes its thickness from the mass its head leaves, and is held along its course", (): void => {
  const record = compile({ ...panel, joints: [], connections: [], physics: { mass: 3, material: "steel" },
    parts: [
      { id: "head", mass: 2, shape: { type: "box", width: 1, height: 1, depth: 1 } },
      { id: "handle", shape: { type: "extrusion", weight: { density: 10, after: ["head"] },
        outer: [{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: -1, y: 1 }],
        course: { along: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }, { x: 0, y: 6, z: 4 }], join: "straight" } } } },
    ],
    sites: [{ id: "grip", at: { part: "handle", station: { distance: 7 } } }],
  });
  const [, ...bars] = record.model.parts;
  assert.equal(bars.length, 2);
  assert.ok(Math.abs(bars.reduce((sum, { id }) => sum + record.model.masses[id]!, 0) - 1) <= ulps(1, 4));
  // A kilogram at that density over 10 metres leaves a section of a hundredth of a square metre.
  const wide = Math.max(...bars.flatMap(({ geometry }) =>
    geometry.type === "mesh" ? [...geometry.mesh.positions].filter((_, i) => i % 3 === 0) : []));
  assert.ok(Math.abs(wide - 0.05) <= ulps(0.05, 64, "single"), `${wide}`);
  const { translation } = record.model.affordances[0]!.frame;
  assert.ok(Math.abs(translation.y - 3) < 1e-12 && Math.abs(translation.z - 4) < 1e-12);
});

test("an elastic strut binds its tip, hand, line and child joint to the measured links", (): void => {
  const bend = { id: "bend", part: "pole", about: { x: 1, y: 0, z: 0 }, length: 4,
    shortest: 0.6, longest: 0.5, halvings: 2 };
  const pole: IModelInput = { ...panel, bends: [bend], connections: [],
    parts: [{ id: "pole", shape: { type: "strut", radius: 0.02,
      from: { part: null }, to: { part: null, offset: { y: 5 } } } }],
    sites: [
      { id: "tip", at: { part: "pole", align: { y: "min" } }, materialPart: "pole" },
      { id: "hand", at: { part: "pole", offset: { y: 1 } }, materialPart: "pole" },
      { id: "cut", at: { part: { path: ["pole"], feature: 2 }, align: { y: "max" } } },
    ],
    joints: [{ id: "catch", kind: "hinge", carries: [], at: { part: "pole", offset: { y: -1 } } }],
  };
  const record = compile(pole);
  const ids = record.model.parts.map((p) => p.id);
  assert.equal(ids.length, 4);
  assert.deepEqual(record.joints.map((j) => [j.id, j.parent]), [
    ["bend3", null], ["bend2", "bend3"], ["bend1", "bend2"], ["catch", "bend2"],
  ]);
  assert.deepEqual(modelProduct(record, { type: "fixedParts" }), [ids[3]]);
  assert.ok(Math.abs(record.model.properties!.centerOfMass.y - 2.5) < 1e-12);
  const hand = record.model.affordances.find((a) => a.id === "hand")!;
  assert.equal(hand.materialPart, ids[3]);
  assert.equal(hand.rides, undefined);
  const cut = record.model.affordances.find((a) => a.id === "cut")!;
  assert.equal(cut.frame.translation.y, 3);
  assert.equal(cut.rides, "bend3");
  const reader = modelReader(record, { tables: ["pose"], sites: [] });
  const [min, max] = reader.joints[0]!.axes[0]!.range!;
  assert.ok(max > 0 && min === -max);
  const past = reader.read({ type: "pose", state: { bend1: [max + 1] } });
  assert.ok(!past.success && past.value !== null);
  assert.deepEqual(past.value.state.bend1, [max + 1]);
  const result = reader.read({ type: "pose", state: { bend1: [max / 2] } });
  assert.ok(result.success);
  const tip = result.value.affordances.find((a) => a.id === "tip")!;
  assert.equal(tip.materialPart, ids[0]);
  assert.ok(Math.abs(tip.frame.translation.z + Math.sin(max * Math.PI / 360)) < 1e-12);
  assert.deepEqual(result.value.parts[3], record.model.parts[3]);
  const wired = compile({ ...pole, physics: null, lines: [{
    id: "tie", radius: 0.002,
    from: { part: "pole", align: { y: "min" } }, to: { part: "pole", offset: { y: 1 } },
  }] });
  const { from, to } = wired.model.spans[0]!;
  assert.ok(from.type === "part" && from.part === ids[0]);
  assert.ok(to.type === "part" && to.part === ids[3]);
  for (const invalid of [{ length: 6 }, { about: { x: 0, y: 1, z: 0 } }, { shortest: 0 }])
    assert.throws(() => compile({ ...pole, bends: [{ ...bend, ...invalid }] }));
  assert.throws(() => compile({ ...pole, joints: [{ ...pole.joints[0]!, id: "bend2" }] }));
});

test("a loft station intersects the actual tapered face at a fractional section", (): void => {
  const beam: IModelInput = { ...panel, connections: [], joints: [],
    parts: [{ id: "beam", shape: { type: "loft", outer: [
      { y: 0, radius: 1, segments: 4 }, { y: 2, radius: 3, segments: 4 },
    ] } }],
    sites: [{ id: "edge", at: { part: "beam", station: { section: 0.5, angle: 45 } } }],
  };
  const { point, normal } = compile(beam).contacts[0]!;
  assert.ok(Math.hypot(point.x - 1, point.y - 1, point.z - 1) < 1e-12);
  assert.ok(Math.abs(normal.y + 1 / Math.sqrt(3)) < 1e-12);
  assert.throws(() => compile({ ...beam, sites: [{ id: "end", at: {
    part: "beam", station: { section: 2 },
  } }] }));
});

test("a drawn crown attaches a single mesh of leaves and weighs just its physical carrier", (): void => {
  const crown: IModelInput = { ...panel, joints: [], sites: [],
    parts: [...panel.parts,
      { id: "leaves", drawn: true, shape: { type: "pattern",
        element: { type: "blade", length: 0.2, rows: 2,
          widths: [{ at: 0, width: 0 }, { at: 0.5, width: 0.1 }, { at: 1, width: 0 }], crossed: true, bend: 30 },
        rule: { type: "scatter", seed: 27,
          place: { type: "twigs", count: 3, pitch: 42, start: 0.1, part: "wood" },
          stem: { length: 0.01, radius: 0.001, stiffness: 1e9, density: 400, damping: 0.1 },
          vary: { size: 0.2, tone: 0.4 } } } },
      { id: "wood", drawn: true, shape: { type: "pattern", rule: { type: "growth", seed: 11,
        fit: { height: 2, radius: 0.1 },
        first: "stem", radius: 0.05, rounds: 1,
        limbs: { stem: { length: 1, taper: 1, gnarl: 0, twist: 0, sections: 2, sides: 5 } } } } },
    ],
    connections: [...panel.connections,
      { parent: { part: "leaf", align: { y: "max" } }, child: { part: "wood" } }],
  };
  const model = compile(crown).model;
  const leaves = model.parts.find((p) => p.id === "leaves")!;
  assert.deepEqual(leaves.transform, model.parts.find((p) => p.id === "wood")!.transform);
  assert.deepEqual(Object.keys(model.masses), ["leaf"]);
  assert.equal(model.properties!.mass, 12);
  assert.ok(leaves.geometry.type === "mesh");
  const mesh = leaves.geometry.mesh;
  assert.equal(mesh.indices!.length, 3 * 2 * 2 * 3);
  assert.equal(mesh.colors!.length, mesh.positions.length);
  assert.ok(mesh.colors!.every((value) => value >= 0.6 && value <= 1));
  assert.ok(Math.abs(model.stems.leaves!.leaves - 0.01) < 1e-15);
  assert.equal(model.stems.leaves!.tip, 0.001);
  assert.deepEqual(compile(crown).model, model);
});

test("a cuff measures its open disc at the site plane, including the supporting post", (): void => {
  const cuff: IModelInput = { ...panel, joints: [], connections: [],
    parts: [{ id: "cuff", shape: { type: "tube", segments: 4, stations: [
      { y: -1, inner: 2, outer: 3 }, { y: 1, inner: 2, outer: 3 },
    ] } }], sites: [{ id: "hole", passes: "circle", at: { part: "cuff" } }],
  };
  assert.ok(Math.abs(compile(cuff).model.affordances[0]!.radius! - Math.SQRT2) < 1e-12);
  // The plane touches only the tip of the first post and the lower edge of the second.
  for (const points of [
    [{ x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: -1 }, { x: 2, y: 1, z: 0 }],
    [{ x: 1, y: 0, z: -1 }, { x: 1, y: 0, z: 1 }, { x: 1, y: 1, z: 0 }, { x: 2, y: 1, z: 0 }],
  ]) {
    const tangent = compile({ ...cuff, parts: [...cuff.parts, { id: "post", shape: { type: "convex", points } }] });
    assert.equal(tangent.model.affordances[0]!.radius, 1);
  }
  const withPost: IModelInput = { ...cuff, parts: [...cuff.parts,
    { id: "post", shape: { type: "capsule", height: 1, radius: 0.5 } }],
    connections: [{ parent: { part: null, offset: { x: 1, y: 0.8 } }, child: { part: "post" } }],
  };
  assert.ok(Math.abs(compile(withPost).model.affordances[0]!.radius! - 0.6) < 1e-12);
  assert.throws(() => compile({ ...withPost, connections: [] }));
  const box: IModelInput = { ...withPost, parts: [...cuff.parts,
    { id: "post", shape: { type: "box", width: 1, height: 2, depth: 1 } }] };
  assert.equal(compile(box).model.affordances[0]!.radius, 0.5);
});

test("aperture height follows the site's Y axis and preserves distances between anchors", (): void => {
  const record = compile({ ...panel, sites: [
    { id: "across", at: { part: "leaf", align: { x: "min" },
      facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } } }, height: { part: "leaf" } },
    { id: "vertical", at: { part: "leaf", align: { y: "min" } },
      height: { between: [{ part: "leaf", align: { y: "min" } }, { part: "leaf", align: { y: "max" } }] } },
    { id: "wall", at: { part: "leaf" }, height: { through: "leaf" } },
  ] });
  const reader = modelReader(record, { tables: ["site"], sites: ["across", "vertical", "wall"] });
  const [across, vertical, wall] = reader.batch([
    { type: "site", state: {}, id: "across", v: 1, placement: identity() },
    { type: "site", state: {}, id: "vertical", v: 1, placement: identity() },
    { type: "site", state: {}, id: "wall", v: 1, placement: identity() },
  ]);
  assert.ok(across.success && vertical.success && wall.success, JSON.stringify([across, vertical, wall]));
  assert.ok(nclose(across.value.frame.translation.x, 2, 1e-14));
  assert.ok(nclose(vertical.value.frame.translation.y, 1.5, 1e-14));
  assert.ok(nclose(wall.value.frame.translation.y, 1.5, 1e-14));
});

test("a surface takes its sizes from a part along its own axes", (): void => {
  const at = { part: "leaf" };
  const model = compile({ ...panel, sites: [
    { id: "edge", at, surface: { type: "span", length: { part: "leaf" }, radius: { part: "leaf" } } },
    { id: "sharp", at, surface: { type: "span", length: 0.4 } },
    { id: "face", at, surface: { type: "rectangle", width: { part: "leaf" }, depth: { part: "leaf" } } },
    // A quarter turn about +X lays the +Z of the surface along the height of the leaf.
    { id: "turned", at, surface: { type: "rectangle", width: 1, depth: { part: "leaf" },
      frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } } } },
    { id: "stated", at, surface: { type: "point" } },
  ] }).model;
  const [edge, sharp, face, turned, stated] = ["edge", "sharp", "face", "turned", "stated"]
    .map((id) => model.affordances.find((one) => one.id === id)?.surface);
  // The leaf is 2 m wide, 3 m high and 1 m deep.
  assert.ok(edge?.type === "line" && !edge.closed && nclose(edge.radius, 0.5, 1e-14));
  assert.deepEqual(edge.points.map(({ x }) => Math.round(x * 1e9) / 1e9), [-1, 1]);
  assert.deepEqual(sharp, { type: "line", points: [{ x: -0.2, y: 0, z: 0 }, { x: 0.2, y: 0, z: 0 }], closed: false, radius: 0 });
  assert.ok(face?.type === "patch" && turned?.type === "patch");
  for (const { x, z } of face.outline) assert.ok(nclose(Math.abs(x), 1, 1e-14) && nclose(Math.abs(z), 0.5, 1e-14));
  for (const { x, z } of turned.outline) assert.ok(nclose(Math.abs(x), 0.5, 1e-14) && nclose(Math.abs(z), 1.5, 1e-14));
  assert.deepEqual(stated, { type: "point" });
});

test("a round surface is a face or a bar along its circle, on a site and on a joint", (): void => {
  const at = { part: "leaf" };
  const frame = { position: { x: 0, y: 0.1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
  const compiled = compile({ ...panel,
    // The leaf is 1 m deep, so it gives a radius of 0.5 m and a thickness of 1 m.
    joints: [{ id: "wheel", kind: "hinge", at, rides: null, travel: 90, carries: ["leaf"],
      surface: { type: "round", radius: 2, thickness: { part: "leaf" }, frame } }],
    sites: [{ id: "end", at, surface: { type: "round", radius: { part: "leaf" } } }] }).model;
  const [wheel, end] = ["wheel", "end"].map((id) => compiled.affordances.find((one) => one.id === id)?.surface);
  assert.ok(wheel?.type === "line" && wheel.closed && nclose(wheel.radius, 0.5, 1e-14));
  assert.deepEqual(wheel.frame, frame);
  for (const { x, y, z } of wheel.points) assert.ok(y === 0 && nclose(Math.hypot(x, z), 2, 1e-14));
  assert.ok(end?.type === "patch");
  for (const { x, z } of end.outline) assert.ok(nclose(Math.hypot(x, z), 0.5, 1e-14));
  // Neighbouring corners stand equally far apart, once round.
  for (const ring of [wheel.points, end.outline]) {
    const steps: readonly number[] = ring.map(({ x, z }, at) => {
      const next = ring[(at + 1) % ring.length]!;
      return Math.hypot(next.x - x, next.z - z);
    });
    for (const step of steps) assert.ok(nclose(step, steps[0]!, 1e-13));
  }
});

test("a joint whose surface cannot be read keeps its movement and tells the cause", (): void => {
  const lost = modelAttempt("model.assembly", () => compile({ ...panel, sites: [],
    joints: [{ id: "wheel", kind: "hinge", at: { part: "leaf" }, rides: null, travel: 90, carries: ["leaf"],
      surface: { type: "round", radius: { part: "missing" } } }] }));
  assert.ok(!lost.success);
  assert.deepEqual(lost.errors.map((error) => error.segments), [["joints", 0, "surface"]]);
});

test("collapsed and unresolved opening heights report their own sites", (): void => {
  const result = modelAttempt("model.assembly", () => compile({ ...panel, sites: [
    { id: "zero", at: { part: null }, height: 0 },
    { id: "absent", at: { part: null }, height: { part: "missing" } },
    { id: "flat", at: { part: null }, height: { between: [{ part: null }, { part: null }] } },
  ] }));
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((issue) => issue.segments), [["sites", 0], ["sites", 1], ["sites", 2]]);
});

test("a bore measures just the two tube walls ahead of its origin", (): void => {
  const record = compile({ ...panel, joints: [], connections: [],
    parts: [{ id: "tube", shape: { type: "tube", segments: 8, stations: [
      { y: -1, inner: 1, outer: 2 }, { y: 1, inner: 1, outer: 2 },
    ] } }], sites: [{ id: "vent", at: { part: null, offset: { x: -4, z: 0.25 },
      facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } } }, depth: { through: "tube" } }],
  });
  assert.ok(Math.abs(record.model.affordances[0]!.depth! - 2) < 1e-12);
});

test("a farthest point follows the model axis across a quarter-turned shaft", (): void => {
  const record = compile({ ...panel, connections: [], joints: [],
    parts: [{ id: "shaft", shape: { type: "strut", radius: 0.01,
      from: { part: null }, to: { part: null, offset: { x: 3 } } } }],
    sites: [{ id: "end", at: { part: "shaft", farthest: { x: 1, y: 0, z: 0 } } }],
  });
  assert.ok(Math.abs(record.contacts[0]!.point.x - 3) < 1e-12);
});

test("a coil consumes only the rope left by the lead and the first loop", (): void => {
  const ring = { type: "torus", radius: 1, tube: 0.02, segments: 4 } as const;
  const coil = (length: number): IModelRecord => compile({ ...panel, joints: [], sites: [], connections: [],
    parts: [{ id: "coil", shape: { ...ring, winds: { length, turns: 2, after: ["lead", "loop"] } } },
      { id: "lead", shape: { type: "strut", radius: 0.02, from: { part: null }, to: { part: null, offset: { y: 3 } } } },
      { id: "loop", shape: ring }],
  });
  const required = 3 + 12 * Math.SQRT2;
  assert.equal(coil(required + 1e-12).model.parts.length, 13);
  assert.throws(() => coil(required - 1e-12));
});

test("a strut connection verifies both ends without replacing its measured span", (): void => {
  const rod: IModelInput = { ...panel, joints: [], sites: [],
    parts: [{ id: "rod", shape: { type: "strut", radius: 0.1,
      from: { part: null }, to: { part: null, offset: { y: 2 } } } }],
    connections: [{ parent: { part: null }, child: { part: "rod", align: { y: "min" } } },
      { parent: { part: null, offset: { y: 2 } }, child: { part: "rod", align: { y: "max" } } }],
  };
  assert.equal(compile(rod).model.parts[0]!.transform!.translation.y, 1);
  assert.throws(() => compile({ ...rod, connections: [{ parent: { part: null }, child: { part: "rod" } }] }));
});

test("a measured head can be placed by the shaft whose mass it determines", (): void => {
  const record = compile({ ...panel, joints: [], sites: [],
    parts: [{ id: "head", mass: 10, shape: { type: "box", width: 1, height: 1, depth: 1 } },
      { id: "shaft", shape: { type: "strut", radius: { density: 100, after: ["head"] },
        from: { part: null }, to: { part: null, offset: { y: 2 } } } }],
    connections: [{ parent: { part: "shaft", align: { y: "max" } }, child: { part: "head" } }],
  });
  assert.equal(record.model.masses.shaft, 2);
  assert.equal(record.model.parts[0]!.transform!.translation.y, 2);
  const shaft = record.model.parts[1]!.geometry;
  assert.ok(shaft.type === "primitive" && shaft.shape.type === "cylinder");
  assert.equal(shaft.shape.radius, Math.sqrt(1 / (100 * Math.PI)));
});

test("two heads share the residual steel mass and solve the cubic for their own length", (): void => {
  const record = compile({ ...panel, joints: [], sites: [], connections: [],
    physics: { mass: 5 * Math.PI, material: "steel" },
    parts: [{ id: "grip", shape: { type: "cylinder", height: 1, radius: 1 } },
      ...[-1, 1].map((side) => ({ id: String(side), shape: { type: "strut" as const,
        radius: { density: 1, after: ["grip"] }, length: { radii: 2 },
        from: { part: null, offset: { y: side / 2 } }, to: { part: null, offset: { y: side } } } }))],
  });
  for (const part of record.model.parts.slice(1)) {
    assert.equal(record.model.masses[part.id], 2 * Math.PI);
    const geometry = part.geometry;
    assert.ok(geometry.type === "primitive" && geometry.shape.type === "cylinder");
    assert.equal(geometry.shape.radius, 1);
    assert.equal(geometry.shape.height, 2);
  }
});

test("a bar cannot carry an independent mass conflicting with the one used to size it", (): void => {
  const result = modelAttempt("model.assembly", () => compile({ ...panel, joints: [], sites: [], connections: [],
    parts: [{ id: "rod", mass: 12, shape: { type: "strut", radius: { density: 100, mass: 9 },
      from: { part: null }, to: { part: null, offset: { y: 2 } } } }],
  }));
  assert.ok(!result.success);
  assert.match(result.errors[0]!.reason, /gives the solid its size/);
});

test("a distant tilted support keeps its local face but refuses a resolved gap", (): void => {
  const placed = (gap: number): IModelRecord => compile({ ...panel, joints: [],
    parts: [{ id: "cap", shape: { type: "box", width: 0.03, height: 0.01, depth: 0.04 } }],
    connections: [{ parent: { part: null, offset: { x: 1e8, y: 1e8 }, turn: { z: 35 } }, child: { part: "cap" } }],
    sites: [{ id: "top", outline: "face", at: { part: "cap", align: { y: "max" }, offset: { y: gap } } }],
  });
  assert.equal(placed(0).model.affordances[0]!.outline!.length, 4);
  const failed = modelAttempt("model.assembly", () => placed(1e-5));
  assert.ok(!failed.success);
  assert.match(failed.errors[0]!.reason, /coincide/);
});

test("the largest centered support rectangle respects every repeated wall", (): void => {
  const record = compile({ ...panel, joints: [],
    parts: [{ id: "base", shape: { type: "box", width: 8, height: 1, depth: 6 } },
      { id: "wall", shape: { type: "box", width: 1, height: 2, depth: 6 } }],
    repeats: [{ parts: ["wall"], at: { part: "base", align: { y: "max" }, offset: { x: -3.5 } },
      course: { type: "line", along: "x", align: "min", length: 6 }, count: 2 }],
    connections: [{ parent: { part: null }, child: { part: "wall", align: { y: "min" } } }],
    sites: [{ id: "well", at: { part: "base", align: { y: "max" } },
      cover: { clear: ["wall"] } }],
  });
  const area = record.model.affordances[0]!.outline!;
  assert.equal(area.length, 4);
  for (const p of area) assert.deepEqual([Math.abs(p.x), p.y, Math.abs(p.z)], [2, 0, 3]);
});

test("the supported area comes from the top polygon rather than the widest loft section", (): void => {
  const record = compile({ ...panel, joints: [], connections: [],
    parts: [{ id: "lid", shape: { type: "loft", outer: [
      { y: 0, segments: 8, radius: 4 }, { y: 1, segments: 8, radius: { x: 2, z: 1 } },
    ] } }],
    sites: [{ id: "top", at: { part: "lid", align: { y: "max" } },
      outline: "face", cover: { clear: [] } }],
  });
  const top = record.model.affordances[0]!;
  assert.equal(top.outline!.length, 8);
  assert.ok(Math.abs(top.width! - 2 * Math.SQRT2) < 1e-12);
  assert.ok(Math.abs(top.depth! - Math.SQRT2) < 1e-12);
});

test("a seat on the rim of a horizontal branch has the bending arm of its axial station", (): void => {
  const record = compile({ ...panel, joints: [], connections: [],
    parts: [{ id: "limb", shape: { type: "strut", radius: 0.1, from: { part: null },
      to: { part: null, offset: { z: 2 } } } }],
    sites: [{ id: "seat", materialPart: "limb",
      at: { part: null, offset: { y: 0.1, z: 1.5 } },
      bears: { rupture: 50000000, root: { part: null, offset: { z: 0.5 } } } }],
  });
  assert.ok(Math.abs(record.model.affordances[0]!.load! - Math.PI * 12500) < 1e-9);
});

test("a hinged panel includes the parallel axis term and the pull site's lever arm", (): void => {
  const record: IModelRecord = compile(panel);
  assert.deepEqual(record.model.properties?.centerOfMass, { x: 1, y: 0, z: 0 });
  assert.deepEqual(modelProduct(record, { type: "jointResistance", joint: "hinge", channel: "travel",
    site: "pull", force: 5 }), { inertia: 17, frictionTorque: 10 });
  assert.deepEqual(modelProduct(record, { type: "drivenParts" }), { hinge: ["leaf"] });
  assert.deepEqual(modelProduct(record, { type: "fixedParts" }), []);
  assert.equal(modelProduct(record, { type: "acoustic" }), "wood");
});

test("an assembly moves its joints, collision and measured mass without parsing literal ids", (): void => {
  const model = compile({
    ...panel, assemblies: { 1: compile(panel) },
    parts: [{ id: '["unit","leaf"]', shape: { type: "sphere", radius: 0.5 } },
      { id: "unit", shape: { type: "assembly", model: { type: "reference", target: "model", id: "panel" } } }],
    joints: [],
    connections: [{ child: { part: "unit" }, parent: { part: null, offset: { x: 3 } } }],
    sites: [{ id: "edge", at: { part: { path: ["unit", "leaf"] }, align: { x: "max" } } }],
  });
  assert.equal(model.model.properties?.mass, 24);
  assert.equal(model.model.properties?.centerOfMass.x, 2);
  const nested = model.features.find((f) => f.source.path.length === 2)!;
  assert.deepEqual(nested.source.path, ["unit", "leaf"]);
  assert.notEqual(nested.partId, model.model.parts[0]!.id);
  assert.equal(model.model.affordances.find((site) => site.id === "edge")!.frame.translation.x, 5);
  const reader = modelReader(model, { tables: ["solids", "pose"], sites: ["edge"] });
  const sample = reader.read({ type: "solids", parts: ["unit"], state: { [reader.joints[0]!.id]: [90] } });
  assert.ok(sample.success);
  assert.equal(sample.value.solids.length, 1);
  const centre = sample.value.solids[0]!.transform.position;
  assert.ok(Math.abs(centre.x - 3) < 1e-12 && Math.abs(centre.z + 1) < 1e-12);
  const posed = reader.read({ type: "pose", state: { [reader.joints[0]!.id]: [90] } });
  assert.ok(posed.success);
  assert.ok(Math.abs(posed.value.affordances.find((a) => a.id === "edge")!.frame.translation.z + 2) < 1e-12);
});

test("a bar ends off the model it is used with, which the compiled bar does not contain", (): void => {
  const reference = { type: "reference", target: "model" } as const;
  const wheel = compile({ ...panel, id: "wheel", joints: [],
    parts: [{ id: "tyre", shape: { type: "cylinder", height: 0.2, radius: 0.3 } }],
    connections: [{ parent: { part: null }, child: { part: "tyre", align: { y: "min" } } }],
    sites: [{ id: "bolt", at: { part: null, offset: { y: 0.05, z: 0.1 } } }],
  });
  const tool: IModelInput = {
    ...panel, id: "tool", stands: true, joints: [], sites: [], assemblies: { 0: wheel },
    parts: [
      { id: "wheel", envelope: true, shape: { type: "assembly", model: { ...reference, id: "wheel" } } },
      { id: "bar", shape: { type: "strut", radius: 0.01, from: { part: null }, to: { part: null, cast: {
        from: { part: null }, stop: { plane: { part: { path: ["wheel", "tyre"] }, align: { y: "max" }, offset: { y: 0.045 } } },
      } } } },
    ],
    connections: [{ parent: { part: null }, child: { part: "wheel", contact: "bolt" } }],
    physics: { material: "steel", mass: 1.5 },
  };
  const record = compile(tool);
  assert.deepEqual(record.model.parts.map((part) => part.name), ["bar"]);
  assert.deepEqual(record.features.map(({ source }) => source.path), [["bar"]]);
  assert.equal(record.model.properties?.mass, 1.5);
  assert.deepEqual(Object.keys(record.solids), ["bar"]);
  const bar = record.model.parts[0]!;
  assert.ok(bar.geometry.type === "primitive" && "height" in bar.geometry.shape);
  // The tyre's face is 0.15 m from the bolt, and the bar goes 45 mm past it.
  assert.ok(nclose(bar.geometry.shape.height, 0.195, 1e-12));
  // The model stands on its own lowest point, not on the wheel's.
  assert.ok(nclose(bar.transform!.translation.y, 0.0975, 1e-12));

  // An opposed mate turns the other model over about the contact.
  const opposed = compile({ ...tool, stands: false, connections: [{
    parent: { part: null, turn: { x: 180 } }, child: { part: "wheel", contact: "bolt" },
  }], parts: [tool.parts[0]!, { id: "bar", shape: { type: "strut", radius: 0.01, from: { part: null },
    to: { part: { path: ["wheel", "tyre"] }, align: { y: "min" } } } }] });
  const end = opposed.model.parts[0]!;
  assert.ok(end.geometry.type === "primitive" && "height" in end.geometry.shape);
  assert.ok(nclose(end.geometry.shape.height, Math.hypot(0.05, 0.1), 1e-12));
  assert.ok(nclose(end.transform!.translation.y, 0.025, 1e-12) && nclose(end.transform!.translation.z, 0.05, 1e-12));

  assert.throws(() => compile({ ...tool, parts: [{ ...tool.parts[0]!, mass: 1 }, tool.parts[1]!] }));
  assert.throws(() => compile({ ...tool, connections: [{ parent: { part: null }, child: { part: "wheel", contact: "nut" } }] }));
  assert.throws(() => compile({ ...tool, joints: [{ id: "turn", kind: "hinge", endless: true, at: { part: null }, carries: ["wheel"] }] }));
});

test("a free sheet keeps its empty holds while a missing support leaves the sheet rigid", () => {
  const film = { type: "sheet", along: "y", source: "test", fabric: { bending: 1e-5 } } as const;
  for (const held of [[], ["missing"]] as const) {
    const input: IModelInput = {
      ...panel, parts: [{ ...panel.parts[0]!, yields: { ...film, held } }],
    };
    const result = modelResult("model.assembly", (issues) =>
      assembleModel(input, (shape, physical) => issues.take(modelForms({ shape, physical }), []), issues));
    if (held.length) {
      assert.ok(!result.success && result.value);
      assert.deepEqual(result.errors.map(({ segments }) => segments), [["parts", 0, "yields", "held", 0]]);
      assert.equal(result.value.model.yields.leaf, undefined);
    } else {
      assert.ok(result.success);
      assert.deepEqual(result.value.model.yields.leaf, { ...film, held });
    }
  }
});

test("stream limits retain the valid resting outlet and report the original output index", () => {
  const input: IModelInput = {
    ...panel, indices: { outputs: [2, 4] },
    rig: { channels: [{ id: "flow", unit: "1", range: null, rest: 0 }] },
    outputs: [
      { channel: "flow", factor: 1, to: { type: "stream", part: "leaf", speed: -1, falls: 0 } },
      { channel: "flow", factor: 1, to: { type: "stream", part: "leaf", speed: 0, falls: 2 } },
    ],
  };
  const result = modelResult("model.assembly", (issues) =>
    assembleModel(input, (shape, physical) => issues.take(modelForms({ shape, physical }), []), issues));
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [
    ["outputs", 2, "to", "speed"], ["outputs", 2, "to", "falls"],
  ]);
  assert.deepEqual(result.value.scene.outputs, [input.outputs![1]]);
});

test("a part's own friction and give reach the product through a nested model, under its placed names", (): void => {
  const against = { against: "rubber", static: 0.7, kinetic: 0.5, source: "wet" } as const;
  const sheet = { type: "sheet", along: "y", held: ["pull"], source: "test",
    fabric: { warp: 100, weft: 100, shear: 10, bending: 1e-5, damping: 0 } } as const;
  const limp: IModelInput = { ...panel, parts: [{ ...panel.parts[0]!, surface: "concrete", friction: [against], yields: sheet }] };
  const child = compile(limp);
  assert.deepEqual(modelProduct(child, { type: "friction", part: "leaf", against: "rubber" }),
    { static: 0.7, kinetic: 0.5, source: "wet" });
  const model = compile({ ...panel, assemblies: { 0: child }, joints: [], connections: [],
    physics: { material: "wood" }, parts: [{ id: "unit", shape: { type: "assembly", model: { type: "reference", target: "model", id: "panel" } } }],
    sites: [{ id: "pull", at: { part: "unit" } }] });
  const id = model.features.find((f) => f.source.path.length === 2)!.partId;
  assert.deepEqual(modelProduct(model, { type: "friction", part: id, against: "rubber" }),
    { static: 0.7, kinetic: 0.5, source: "wet" });
  const give = model.model.yields[id]!;
  assert.ok(give.type === "sheet");
  assert.notEqual(give.held[0], "pull");
  assert.ok(model.model.affordances.some((site) => site.id === give.held[0]));
  assert.deepEqual(modelProduct(compile(panel), { type: "yields" }), {});
});

test("a cord and what lies on it keep their names through a nested model", (): void => {
  const cord = { type: "cord", held: ["pull"], carries: ["bead"], deviation: 0.001,
    matter: { stretch: null, bend: 0, twist: 0, damping: 0.1, source: "test" } } as const;
  const rope: IModelInput = { ...panel, joints: [], connections: [],
    parts: [
      { id: "lash", shape: { type: "path", points: [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }], radius: 0.01 }, yields: cord },
      { id: "bead", shape: { type: "sphere", radius: 0.02 } },
    ],
    sites: [{ id: "pull", at: { part: "lash" } }] };
  const child = compile(rope);
  assert.deepEqual(child.model.yields, { lash: cord });
  const model = compile({ ...panel, assemblies: { 0: child }, joints: [], connections: [], sites: [],
    physics: { material: "wood" },
    parts: [{ id: "unit", shape: { type: "assembly", model: { type: "reference", target: "model", id: "panel" } } }] });
  const [give] = Object.values(model.model.yields);
  assert.ok(give?.type === "cord");
  assert.ok(model.model.affordances.some((site) => site.id === give.held[0]));
  assert.ok(model.model.parts.some((part) => part.id === give.carries![0]));
  // Loose at both ends, it is a cord as well.
  assert.deepEqual(compile({ ...rope, parts: [{ ...rope.parts[0]!, yields: { ...cord, held: [], carries: [] } }, rope.parts[1]!] })
    .model.yields.lash, { type: "cord", held: [], deviation: 0.001, matter: cord.matter });
});

test("sheet accuracy follows the placed part and keeps the source index of a bad limit", () => {
  const sheet = { type: "sheet", along: "y", held: ["pull"], source: "test",
    fabric: { bending: 1e-5 }, accuracy: { traction: Infinity, compliance: 0, nodalError: 0 } } as const;
  const leaf = panel.parts[0]!;
  assert.deepEqual(compile({ ...panel, parts: [{ ...leaf, yields: sheet }] }).model.yields, { leaf: sheet });
  const bad: IModelInput = {
    ...panel, partIndices: [7],
    parts: [{ ...leaf, yields: { ...sheet, accuracy: { ...sheet.accuracy, nodalError: -1 } } }],
  };
  const result = modelResult("model.assembly", (issues) =>
    assembleModel(bad, (shape, physical) => issues.take(modelForms({ shape, physical }), []), issues));
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ segments }) => segments), [["parts", 7, "yields", "accuracy", "nodalError"]]);
  assert.deepEqual(result.value.model.yields, {});
});

test("a friction pair or a give that no test could measure is refused at its own field", (): void => {
  const leaf = panel.parts[0]!;
  const pair = { against: "rubber", static: 0.7, kinetic: 0.5, source: "wet" } as const;
  const seat = { type: "squeeze", area: 0.03, greatest: 0.1, source: "test",
    readings: [{ load: 100, depth: 0.02 }, { load: 300, depth: 0.05 }] } as const;
  assert.deepEqual(compile({ ...panel, parts: [{ ...leaf, yields: seat }] }).model.yields, { leaf: seat });
  // Bending alone declares a sheet that keeps its lengths and angles.
  const film = { type: "sheet", along: "y", held: ["pull"], source: "test", fabric: { bending: 1e-5 } } as const;
  assert.ok(compile({ ...panel, parts: [{ ...leaf, yields: film }] }).model.yields.leaf);
  const cases: readonly (readonly [Partial<IModelInput["parts"][number]>, readonly (string | number)[]])[] = [
    [{ yields: { ...film, fabric: { bending: 0 } } }, ["yields", "fabric", "bending"]],
    [{ yields: { ...film, fabric: { bending: 1e-5, shear: 0 } } }, ["yields", "fabric", "shear"]],
    [{ friction: [pair, pair] }, ["friction", 1, "against"]],
    [{ friction: [{ ...pair, kinetic: 0.8 }] }, ["friction", 0, "kinetic"]],
    [{ drawn: true, friction: [pair] }, ["friction"]],
    [{ yields: { ...seat, area: 0 } }, ["yields", "area"]],
    [{ yields: { ...seat, readings: [] } }, ["yields", "readings"]],
    [{ yields: { ...seat, readings: [seat.readings[1], seat.readings[0]] } }, ["yields", "readings", 1, "load"]],
    [{ yields: { ...seat, readings: [seat.readings[0], { load: 100, depth: 0.02 }] } }, ["yields", "readings", 1, "depth"]],
    [{ yields: { ...seat, greatest: 0.04 } }, ["yields", "greatest"]],
    [{ yields: { type: "sheet", along: "x", held: ["nowhere"], source: "test",
      fabric: { warp: 1, weft: 1, shear: 1, bending: 1, damping: 0 } } }, ["yields", "held", 0]],
    [{ yields: { ...film, open: 1 } }, ["yields", "open"]],
    [{ yields: { ...film, carries: ["leaf"] } }, ["yields", "carries", 0]],
    [{ yields: { type: "cord", held: [], matter: { stretch: null, bend: 0, twist: 0, damping: 0, source: "test" } } }, ["yields"]],
  ];
  for (const [change, path] of cases) {
    const result = modelAttempt("model.assembly", () => compile({ ...panel, parts: [{ ...leaf, ...change }] }));
    assert.ok(!result.success);
    assert.deepEqual(result.errors[0]!.segments, ["parts", 0, ...path]);
  }
});

test("failed forms leave out only themselves and what hangs from them, each told at its authored slot", (): void => {
  const invalid: IModelInput = {
    ...panel, sites: [], joints: [],
    parts: [
      { id: "leaf", shape: { type: "box", width: 0, height: -1, depth: 1 } },
      { id: "handle", shape: { type: "sphere", radius: 1 } },
      { id: "pin", shape: { type: "sphere", radius: -1 } },
      { id: "dial", shape: { type: "sphere", radius: 0.5 } },
    ],
    partIndices: [1, 3, 4, 6],
    connections: [{ parent: { part: "leaf" }, child: { part: "handle" } }],
  };
  const result = modelResult("model.assembly", (issues) =>
    assembleModel(invalid, (shape, physical, index) => issues.take(modelForms({ shape, physical }),
      ["parts", index, "shape"]), issues));
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => [...error.via?.[0]?.segments ?? [], ...error.segments]), [
    ["parts", 1, "shape", "width"], ["parts", 1, "shape", "height"], ["parts", 3, "shape"], ["parts", 4, "shape", "radius"],
  ]);
  assert.deepEqual(result.errors[2]!.causes, [result.errors[0]]);
  // The knob is the whole of what is left, so it bears the stated mass.
  const { model } = result.value!;
  assert.deepEqual(model.parts.map(({ id }) => id), ["dial"]);
  assert.equal(model.properties!.mass, 12);
  assert.equal(compile(panel).model.id, panel.id);
});

test("a directed comparison measures the posed pull arm and rejects a vanished projection", (): void => {
  const reader = modelReader(compile(panel), { tables: ["direction"], sites: ["hinge", "pull"] });
  const [angle, parallel] = reader.batch([
    { type: "direction", state: { hinge: [45] }, from: "x",
      to: { from: { site: "hinge" }, to: { site: "pull" } }, around: "y" },
    { type: "direction", state: {}, from: "x", to: "y", around: "x" },
  ]);
  assert.ok(angle.success && Math.abs(angle.value.angleDegrees! - 45) < 1e-12);
  assert.ok(!parallel.success);
});

test("posed solids and replacement frames isolate model-space reads from rest mass", (): void => {
  const record = compile(panel);
  const reader = modelReader(record, { tables: ["solids", "repose"], sites: [] });
  const frame = { ...identity(), translation: { x: 1.25, y: 0, z: 0 } };
  const [turned, empty, missing, shifted, original] = reader.batch([
    { type: "solids", state: { hinge: [90] } },
    { type: "solids", state: {}, parts: [] },
    { type: "repose", contacts: {}, transforms: { absent: frame } },
    { type: "repose", contacts: {}, transforms: { leaf: frame } },
    { type: "solids", state: {} },
  ]);
  assert.ok(turned.success && empty.success && !missing.success && shifted.success && original.success);
  assert.ok(Math.abs(turned.value.solids[0]!.transform.position.z + 1) < 1e-12);
  assert.equal(empty.value.solids.length, 0);
  assert.equal(original.value.solids[0]!.transform.position.x, 1);
  assert.deepEqual(shifted.value.model.properties, record.model.properties);
  assert.deepEqual(shifted.value.model.parts[0]!.transform, frame);
});

test("a joint that rolls goes round without end, and a dial of one turn stops", (): void => {
  const { joints, model } = compile({ ...panel, joints: (["wheel", "dial"] as const).map((id, i) => ({
    id, kind: "hinge" as const, at: { part: null, offset: { x: i ? -1 : 1, y: 0.3, z: -0.2 } },
    carries: [], travel: 360, ...(id === "wheel" && { rollingRadius: 0.3 }),
  })) });
  assert.deepEqual(joints.map(({ id, axes }) => [id, axes[0]!.range]), [["wheel", null], ["dial", [0, 360]]]);
  assert.deepEqual(model.affordances.map(({ rollingRadius }) => rollingRadius).filter((radius) => radius !== undefined), [0.3]);
});

test("dry friction is resolved independently of unavailable pairs", (): void => {
  const record = compile(panel);
  // Nobody measured these pairs. Glass has nothing against itself, so wood on wood stands for
  // the first. Steel on steel has 0.6 and 0.3, so the second is the mean of both.
  for (const [against, still, kinetic] of [["glass", 0.5, 0.3], ["steel", 0.55, 0.3]] as const) {
    const assumed = modelAttempt("model.product", (issues) =>
      modelProduct(record, { type: "friction", part: "leaf", against }, issues));
    assert.ok(assumed.success);
    const value = assumed.value as IAutoMovieModelProducts.IFriction;
    assert.ok(Math.abs(value.static - still) < 1e-15 && Math.abs(value.kinetic - kinetic) < 1e-15);
    assert.deepEqual(assumed.warnings?.map(({ producer, kind, value, segments }) => [producer, kind, value, segments]),
      [["model.friction", "missing", against, ["against"]]]);
  }
  const missing = modelAttempt("model.product", (issues) =>
    modelProduct(record, { type: "friction", part: null, against: "glass" }, issues));
  assert.ok(!missing.success);
  assert.deepEqual(missing.errors.map(({ producer, kind, segments }) => [producer, kind, segments]),
    [["model.friction", "reference", ["part"]]]);
  const pair = modelProduct(record, { type: "friction", part: "leaf", against: "wood" });
  assert.ok(pair && typeof pair === "object" && "static" in pair && pair.static === 0.5);
});

test("a rig-only fixed link publishes its contact body in the same frame as its solids", () => {
  const physical = { mass: 1, restitution: 0.6, centerOfMass: { x: 1, y: 0, z: 0 } };
  const scene = { ...compile(panel).scene, body: null, parts: [], affordances: [], entity: {
    id: "ball", sites: [], joints: [],
    root: { id: "ball", frame: { position: { x: 0, y: 2, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } } },
    bodies: [{ link: "ball", body: physical, parts: [], shapes: [] }],
  } };
  const value = suppliedModel(scene, true);
  assert.deepEqual(modelProduct(value, { type: "body" }), { ...physical, centerOfMass: { x: -1, y: 2, z: 0 } });
  assert.equal(value.model.restitution, 0.6);
  assert.equal(physical.centerOfMass.x, 1);
  assert.equal(modelProduct(suppliedModel(scene), { type: "body" }), null);
});

test("supplied sites use their link even when a root part has its name", () => {
  const { scene } = compile(panel);
  const frame = { position: { x: 0, y: 0, z: 0 }, rotation: identity().rotation };
  const entity: IAutoMovieSuppliedEntity = {
    id: "frame", root: { id: "base", frame },
    joints: [{ parent: "base", child: "leaf", frame, motion: { type: "axes", axes: [{
      id: "spin", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: null, rest: 0,
    }] } }],
    bodies: [{ link: "base", body: null, shapes: [], parts: ["leaf"] }],
    sites: [{ id: "grip", link: "leaf", affordance: { id: "grip", frame: identity(), extent: null } }],
  };
  const record = suppliedModel({ ...scene, entity, affordances: [] });
  assert.equal(record.links.leaf, undefined);
  assert.equal(record.model.affordances[0]!.rides, "leaf");
});

test("supplied site membership reads each stated affordance once while preserving its priority", () => {
  const { scene } = compile(panel);
  const counts = [8, 16].map((n) => {
    let probes = 0;
    const affordances = Array.from({ length: n }, (_, i) => ({
      get id() { ++probes; return String(i); }, frame: identity(), extent: null,
    }));
    const frame = { position: { x: 0, y: 0, z: 0 }, rotation: identity().rotation };
    const result = suppliedModel({ ...scene, affordances, entity: {
      id: "frame", root: { id: "base", frame }, joints: [], bodies: [],
      sites: Array.from({ length: n }, (_, i) => ({
        id: String(2 * i), link: "base", affordance: { id: String(2 * i), frame: identity(), extent: null },
      })),
    } });
    assert.equal(result.model.affordances.length, n + n / 2);
    assert.equal(result.model.affordances[0], affordances[0]);
    return probes;
  });
  assert.deepEqual(counts, [8, 16]);
});

test("the links of a supplied entity come in any order, and one that cannot move rides the one before it", (): void => {
  const { scene } = compile(panel);
  const at = (x: number, y: number = 0) => ({ position: { x, y, z: 0 }, rotation: identity().rotation });
  const swings: IAutoMovieRigJointMotion = { type: "axes", axes: [
    { id: "turn", motion: "turn", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 90 }, rest: 0 },
  ] };
  const grip = { id: "grip", frame: identity(), extent: null };
  const entity: IAutoMovieSuppliedEntity = {
    id: "door", root: { id: "jamb", frame: at(0, 1) },
    joints: [
      { parent: "hinge", child: "dial", frame: at(0.5), motion: { type: "axes", axes: [] } },
      { parent: "jamb", child: "hinge", frame: at(0, -1), motion: swings },
    ],
    bodies: [
      { link: "hinge", body: scene.body!, parts: ["leaf"], shapes: [] },
      { link: "dial", body: { mass: 1, centerOfMass: { x: 0.25, y: 0, z: 0 } }, parts: [], shapes: [] },
    ],
    sites: [{ id: "grip", link: "dial", affordance: grip }],
    ends: [{ id: "push", from: "dial", site: "grip", rest: at(1) }],
  };
  const value = suppliedModel({ ...scene, affordances: [], entity });
  assert.deepEqual(value.joints.map(({ id, parent, parts }) => [id, parent, parts]), [["hinge", null, ["leaf"]]]);
  const folded = value.model.entity!;
  assert.deepEqual(folded.bodies.map(({ link, body }) => [link, body?.centerOfMass?.x]), [["hinge", scene.body!.centerOfMass!.x], ["hinge", 0.75]]);
  assert.deepEqual(folded.sites.map(({ link, affordance }) => [link, affordance.frame.translation.x]), [["hinge", 0.5]]);
  assert.deepEqual(value.statedRig!.ends!.map(({ from, site, rest }) => [from, site, rest!.position.x]), [["hinge", "grip", 1.5]]);
  const reader = modelReader(value, { tables: ["pose"], sites: [] });
  const [turned, beyond] = reader.batch([
    { type: "pose", state: { hinge: [90] } },
    { type: "pose", state: { hinge: [180] } },
  ]);
  assert.ok(turned.success && !beyond.success && beyond.value !== null);
  assert.ok(vclose(turned.value.parts[0]!.transform!.translation, { x: 0, y: 0, z: -1 }, 1e-12));
  // An angle beyond the range of its joint is drawn as asked and told.
  assert.ok(vclose(beyond.value.parts[0]!.transform!.translation, { x: -1, y: 0, z: 0 }, 1e-12));

  // What hangs from no link of the entity is told, and the rest is read.
  const loose = modelResult("model.supplied", (issues) => suppliedModel({ ...scene, affordances: [], entity: {
    ...entity, joints: [...entity.joints, { parent: "absent", child: "latch", frame: at(0), motion: swings }],
    bodies: [...entity.bodies, { link: "latch", body: null, parts: [], shapes: [] }],
  } }, false, issues));
  assert.ok(!loose.success);
  assert.deepEqual(loose.errors.map(({ segments }) => segments), [["entity", "joints", 2, "parent"], ["entity", "bodies", 2, "link"]]);
  assert.deepEqual(loose.value?.joints.map(({ id }) => id), ["hinge"]);

  // A supplied asset with two sound boxes and one unresolved material preserves both parts with unassigned material.
  const twoBoxes = {
    ...scene,
    parts: [
      { ...scene.parts[0]!, id: "good", material: scene.materials[0]?.id ?? null },
      { ...scene.parts[0]!, id: "unassigned", material: "missing-mat" },
      { ...scene.parts[0]!, id: "good", material: scene.materials[0]?.id ?? null },
    ],
  };
  const partialSupplied = modelResult("model.supplied", (issues) => {
    admitModelAsset(twoBoxes, issues);
    return suppliedModel(twoBoxes, false, issues);
  });
  assert.equal(partialSupplied.success, false);
  assert.ok(partialSupplied.value !== null);
  assert.deepEqual(partialSupplied.value.model.parts.map((p) => [p.id, p.material]), [
    ["good", scene.materials[0]?.id ?? null],
    ["unassigned", null],
  ]);
  assert.ok(partialSupplied.errors.some((e) => e.segments.join(".") === "source.model.parts.1.material"));
  assert.ok(partialSupplied.errors.some((e) => e.segments.join(".") === "source.model.parts.2.id"));

  // Empty supplied asset still returns value: null.
  const emptySupplied = modelResult("model.supplied", (issues) => {
    admitModelAsset({ ...scene, parts: [] }, issues);
    return suppliedModel({ ...scene, parts: [] }, false, issues);
  });
  assert.equal(emptySupplied.success, false);
  assert.equal(emptySupplied.value, null);
});

test("a joint of a rig keeps its own statement beside the coordinates that a model has", (): void => {
  const free = { range: null, rest: 0 };
  const [x, y, z] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
  const told: string[] = [];
  const read = (motion: IAutoMovieRigJointMotion) => {
    const { kind, axes } = suppliedJoint(motion, (reason) => told.push(reason));
    return [kind, axes.map(({ direction, unit, range }) => [direction, unit, range])];
  };
  assert.deepEqual(read({ type: "ball", axis: y, side: z, x: free, y: { range: { least: -5, most: 9 }, rest: 0 }, twist: free }),
    ["ball", [[z, "deg", null], [x, "deg", [-5, 9]], [y, "deg", null]]]);
  assert.deepEqual(read({ type: "axes", axes: [{ id: "a", motion: "slide", direction: x, ...free }] }), ["slider", [[x, "m", null]]]);
  assert.deepEqual(read({ type: "axes", axes: [
    { id: "a", motion: "turn", direction: x, ...free }, { id: "b", motion: "turn", direction: y, ...free },
  ] }), ["ball", [[y, "deg", null], [z, "deg", [0, 0]], [x, "deg", null]]]);
  assert.deepEqual(told, []);
  assert.deepEqual(read({ type: "axes", axes: [
    { id: "a", motion: "turn", direction: x, ...free }, { id: "b", motion: "slide", direction: x, ...free },
  ] }), ["ball", []]);
  assert.equal(told.length, 1);
});

test("posed site support projects all vertices and refuses a point contact", (): void => {
  const record = compile({ ...panel, sites: [...panel.sites,
    { id: "top", outline: "face", at: { part: "leaf", align: { y: "max" } } }] });
  const reader = modelReader(record, { tables: ["siteExtent"], sites: ["top", "pull"] });
  const [point, polygon] = reader.batch([
    { type: "siteExtent", site: "pull", state: {}, along: "x" },
    { type: "siteExtent", site: "top", state: { hinge: [90] }, along: "z" },
  ]);
  assert.ok(!point.success && polygon.success);
  assert.ok(Math.abs(polygon.value.min + 2) < 1e-12 && Math.abs(polygon.value.max) < 1e-12);
});

test("batch support uses a tilted panel axis and isolates refused and mutable reads", (): void => {
  const reader: IAutoMovieModelReader = modelReader(compile(panel), {
    tables: ["pose", "site", "extent"], sites: ["pull"],
  });
  const state: IAutoMovieModelReader.IState = { hinge: [45] };
  const [pose, bad, span, site] = reader.batch([
    { type: "pose", state },
    { type: "pose", state: { hinge: [91] } },
    { type: "extent", state, parts: ["leaf"], along: { x: Math.SQRT1_2, y: 0, z: -Math.SQRT1_2 } },
    { type: "site", state, id: "pull", placement: identity() },
  ]);
  assert.ok(pose.success && !bad.success && span.success && site.success);
  // One degree past its stop the leaf is drawn as asked, and the stop is told.
  assert.deepEqual(bad.errors.map(({ segments, reason, value }) => ({ segments, reason, value })),
    [{ segments: ["state", "hinge", 0], reason: "Coordinate outside travel on hinge.travel", value: 91 }]);
  const leaf = bad.value!.parts[0]!.transform!.translation;
  const angle: number = 91 * Math.PI / 180;
  assert.ok(Math.abs(leaf.x - Math.cos(angle)) < 1e-14 && Math.abs(leaf.z + Math.sin(angle)) < 1e-14);
  assert.ok(Math.abs(span.value.min) < 1e-14 && Math.abs(span.value.max - 2) < 1e-14);
  assert.ok(Math.abs(site.value.frame.translation.z + Math.SQRT2) < 1e-14);
  pose.value.parts[0]!.transform!.translation.x = 100;
  const next = reader.read({ type: "pose", state });
  assert.ok(next.success && Math.abs(next.value.parts[0]!.transform!.translation.x - Math.SQRT1_2) < 1e-14);
  assert.ok(!reader.read({ type: "state", state }).success);
  assert.ok(!reader.read({ type: "pose", state: { hinge: [NaN] } }).success);
  // A joint that nobody declared is told and left out, and the others stand as asked.
  const stray = reader.read({ type: "pose", state: { ...state, nobody: [1] } });
  assert.ok(!stray.success);
  assert.deepEqual(stray.errors.map(({ segments }) => segments), [["state", "nobody"]]);
  assert.deepEqual(stray.value, next.value);
});

test("a preparation goes on without a site or a table that the model does not have", (): void => {
  const prepared = modelResult("model.prepare", (issues) =>
    modelReader(compile(panel), { tables: ["pose", "site"], sites: ["nobody", "pull"] }, issues));
  assert.ok(!prepared.success);
  assert.deepEqual(prepared.errors.map(({ segments, value }) => ({ segments, value })),
    [{ segments: ["sites", 0], value: "nobody" }]);
  const [found, lost] = prepared.value!.batch([
    { type: "site", state: {}, id: "pull", placement: identity() },
    { type: "site", state: {}, id: "nobody", placement: identity() },
  ]);
  assert.ok(found.success && !lost.success);
  assert.equal(lost.value, null);
});

test("a posed seat uses its front edge, local offset and moving mass centre", (): void => {
  const record = compile({ ...panel, sites: [
    { id: "seat", at: { part: "leaf" }, width: 2, depth: 1 },
  ] });
  const reader = modelReader(record, { tables: ["site", "distance"], sites: ["seat"] });
  const state = { hinge: [90] };
  const [seat, depth, invalid, mass] = reader.batch([
    { type: "site", state, id: "seat", u: 1, v: 1, placement: identity() },
    { type: "distance", state, from: { site: "seat" },
      to: { site: "seat", v: 1, offset: { z: 0.25 } }, along: { site: "seat", axis: "z" } },
    { type: "distance", state, from: { site: "seat", v: 2 }, to: { at: {} } },
    { type: "distance", state, from: { centreOfMass: true }, to: { parts: ["leaf"], align: { z: "min" } } },
  ]);
  // The hinge turns the front corner (2, 0, 0.5) a quarter turn about Y.
  assert.ok(seat.success && Math.abs(seat.value.frame.translation.x - 0.5) < 1e-14);
  assert.ok(Math.abs(seat.value.frame.translation.z + 2) < 1e-14);
  assert.ok(depth.success && Math.abs(depth.value.metres - 0.75) < 1e-14);
  assert.ok(!invalid.success);
  assert.ok(mass.success && Math.abs(mass.value.metres - 1) < 1e-14);
});

test("a segment through a triangulated face diagonal counts each surface once", (): void => {
  const reader = modelReader(compile(panel), { tables: ["crossings"], sites: [] });
  const from = { at: { x: 1, z: -1 } };
  const to = { at: { x: 1, z: 1 } };
  const [out, back, zero] = reader.batch([
    { type: "crossings", state: {}, from, to },
    { type: "crossings", state: {}, from: to, to: from, parts: ["leaf"] },
    { type: "crossings", state: {}, from, to: from },
  ]);
  assert.ok(out.success && out.value.count === 2);
  assert.deepEqual(back, out);
  assert.ok(!zero.success);
});

test("the joint's own travel turns its working axes together with the driven part", (): void => {
  const reader = modelReader(compile(panel), { tables: ["direction"], sites: ["hinge", "pull"] });
  const result = reader.read({ type: "direction", state: { hinge: [90] },
    from: { site: "hinge", axis: "x" }, to: { from: { site: "hinge" }, to: { site: "pull" } } });
  assert.ok(result.success && nclose(result.value.angleDegrees!, 0, 1e-12));
});

test("a board projects its width across a sloping run and keeps the endpoints on its lower face", (): void => {
  const record = compile({ ...panel, sites: [], joints: [], connections: [],
    parts: [{ id: "board", shape: { type: "plate", width: 2, thickness: 1, lies: "above",
      from: { part: null }, to: { part: null, offset: { x: 3, z: 4 } } } }],
  });
  const forward = rotateVector(record.model.parts[0]!.transform!.rotation, { x: 0, y: 0, z: 1 });
  assert.ok(nclose(forward.x, 0.6, 1e-12) && nclose(forward.z, 0.8, 1e-12));
  assert.ok(nclose(record.model.parts[0]!.transform!.translation.y, 0.5, 1e-12));
});

test("a station on a circumscribed arc reaches the built corner or edge", (): void => {
  const record = compile({ ...panel, joints: [], connections: [],
    parts: [{ id: "rim", shape: { type: "path", radius: 0.1, points: [
      { center: { x: 0, y: 0 }, radii: { x: 1, y: 1 }, from: 0, to: 180, segments: 2, touch: "face" },
    ] } }],
    sites: [90, 45].map((angle) => ({ id: String(angle),
      at: { part: "rim", station: { arc: 0, angle } } })),
  });
  const [corner, edge] = record.model.affordances;
  assert.ok(nclose(corner!.frame.translation.y, Math.SQRT2, 1e-12));
  assert.ok(nclose(edge!.frame.translation.y, Math.SQRT1_2, 1e-12));
});

test("a posed solid gap follows the carrying joint and is measured without a missing part", (): void => {
  const record = compile({ ...panel, parts: [...panel.parts,
    { id: "wall", shape: { type: "box", width: 1, height: 1, depth: 1 } }],
    connections: [...panel.connections, { parent: { part: null, offset: { x: 4 } }, child: { part: "wall" } }],
  });
  const reader = modelReader(record, { tables: ["gap"], sites: [] });
  const [rest, moved, bad, some] = reader.batch([
    { type: "gap", state: {}, from: ["leaf"], to: ["wall"] },
    { type: "gap", state: { hinge: [90] }, from: ["leaf"], to: ["wall"] },
    { type: "gap", state: {}, from: ["missing"], to: ["wall"] },
    { type: "gap", state: {}, from: ["leaf", "missing"], to: ["wall"] },
  ]);
  assert.ok(rest.success && Math.abs(rest.value.metres - 1.5) < 1e-9);
  assert.ok(moved.success && Math.abs(moved.value.metres - 3) < 1e-9);
  // Nothing is left to measure from.
  assert.ok(!bad.success && bad.value === null);
  assert.ok(!some.success && Math.abs(some.value!.metres - 1.5) < 1e-9);
  assert.deepEqual(some.errors.map((item) => item.segments), [["from", 1]]);
});

test("a posed fragment keeps its handle, mass and spin after an impossible intervening impact", (): void => {
  const record = compile({ ...panel, physics: { mass: 14, material: "wood", rests: "wood", ground: "wood",
    restitution: 0.4, drag: { area: 6, coefficient: 1 }, outcome: { fracture: 80, passLoss: 0.5 } },
    parts: [...panel.parts, { id: "frame", shape: { type: "box", width: 1, height: 1, depth: 1 } }],
    connections: [...panel.connections, { parent: { part: null, offset: { x: 4 } }, child: { part: "frame" } }],
    fragments: [{ id: "door", parts: ["leaf"] }],
  });
  const reader = modelReader(record, { tables: ["broken"], sites: [] });
  const impact = (energy: number, z: number) => reader.read({ type: "broken", state: { hinge: [90] },
    hit: { energy, momentum: { x: 0, y: 0, z }, at: { x: 2, y: 0, z: 0 } } });
  const below = impact(79, 2);
  assert.ok(below.success && !below.value.split);
  const at = impact(80, 2);
  assert.ok(at.success && at.value.split?.remainder);
  const split = at.value.split;
  const leaf = split.fragments[0]!.model;
  assert.equal(leaf.properties!.mass, 12);
  assert.ok(Math.abs(leaf.properties!.centerOfMass.z + 1) < 1e-12);
  assert.equal(split.remainder!.properties!.mass, 2);
  assert.deepEqual(leaf.affordances.map((a) => a.id), ["hinge", "pull"]);
  assert.equal(split.velocity.z * 14, 2);
  assert.ok(split.angularVelocity.y < 0);
  assert.ok(!impact(80, 1000).success);
  assert.deepEqual(impact(80, 2), at);
  assert.equal(at.value.scenes, undefined);
  const capture = (energy: number) => reader.read({ type: "broken", scenes: true, state: { hinge: [90] },
    hit: { energy, momentum: { x: 0, y: 0, z: 2 }, at: { x: 2, y: 0, z: 0 } } });
  const intact = capture(79);
  assert.ok(intact.success && intact.value.scenes === undefined);
  const result = capture(80);
  assert.ok(result.success && result.value.scenes?.remainder);
  assert.deepEqual(result.value.split, split);
  const { remainder, fragments } = result.value.scenes;
  const { id, scene } = fragments[0]!;
  assert.equal(id, "door");
  assert.notEqual(scene.id, remainder.id);
  assert.equal(remainder.body!.mass, 2);
  assert.equal(scene.body!.mass, 12);
  assert.deepEqual(scene.body!.centerOfMass, leaf.properties!.centerOfMass);
  assert.deepEqual(scene.parts, leaf.parts);
  assert.deepEqual(scene.materials, leaf.materials);
  assert.deepEqual(scene.affordances, leaf.affordances);
  assert.ok(record.scene.body!.drag);
  for (const part of [split.remainder!, leaf]) {
    assert.equal(part.contact, null);
    assert.equal(part.drag, null);
    assert.equal(part.restitution, null);
    assert.equal(part.friction, null);
    assert.equal(part.kineticFriction, null);
  }
  for (const part of [scene, remainder])
    assert.deepEqual(Object.keys(part.body!).sort(compareCodeUnits), ["centerOfMass", "mass"]);
  scene.parts.length = 0;
  assert.deepEqual(impact(80, 2), at);
});

test("a break names the parts whose mass no piece counts", (): void => {
  const sheet: IAutoMovieModelShape = { type: "sheet", outline: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }] };
  const block = (id: string): IModelInput["parts"][number] =>
    ({ id, shape: { type: "box", width: 1, depth: 1, height: 1 } });
  const broken = (parts: IModelInput["parts"]) => {
    const record = compile({ ...panel, joints: [], sites: [], connections: [], parts,
      physics: { density: 2, material: "wood", rests: "wood", ground: "wood", outcome: { fracture: 80 } },
      fragments: [{ id: "loose", parts: parts.filter(({ id }) => id !== "post").map(({ id }) => id) }] });
    const sample = modelReader(record, { tables: ["broken"], sites: [] }).read({ type: "broken", state: {},
      hit: { energy: 80, momentum: { x: 0, y: 0, z: 1 } } });
    assert.ok(sample.success && sample.value.split);
    return sample.value.split;
  };
  // A cubic metre of 2 kg on each side. The sheet has matter without volume, the print is only drawn.
  const split = broken([block("post"), block("leaf"), { id: "sheet", shape: sheet }, { id: "print", drawn: true, shape: sheet }]);
  assert.deepEqual(split.unweighed, ["sheet"]);
  const loose = split.fragments[0]!.model;
  assert.deepEqual(loose.parts.map(({ id }) => id), ["leaf", "sheet", "print"]);
  assert.equal(loose.properties!.mass, 2);
  assert.deepEqual(broken([block("post"), block("leaf")]).unweighed, []);
});

test("a declared breaking energy needs a fragment layout at assembly", (): void => {
  const result = modelAttempt("model.assembly", () => compile({ ...panel,
    physics: { mass: 14, material: "wood", outcome: { fracture: 80 } },
  }));
  assert.ok(!result.success);
  assert.deepEqual(result.errors[0]!.segments, ["fragments"]);
});

test("an inclined cast stops at the first forward plane or sphere", (): void => {
  const record = compile({ ...panel, sites: [{
    id: "head", at: { part: "leaf", cast: {
      from: { part: null, turn: { x: -35 } },
      stop: [{ distance: 5, from: { part: null } }, { plane: { part: null, offset: { y: 1 } } }],
    } },
  }] });
  const { translation } = record.model.affordances.find((a) => a.id === "head")!.frame;
  assert.ok(Math.abs(translation.y - 1) < 1e-12);
  assert.ok(Math.abs(translation.z + 1 / Math.tan(55 * Math.PI / 180)) < 1e-12);
});

test("the weight borne on a support while the model hangs on an axis divides its mass", (): void => {
  const block = (id: string): IModelInput["parts"][number] =>
    ({ id, shape: { type: "box", width: 1, depth: 1, height: 1 } });
  const seat = (part: string, z: number): IModelInput["connections"][number] =>
    ({ parent: { part: null, offset: { z } }, child: { part } });
  const gun: IModelInput = { ...panel, joints: [], sites: [],
    parts: [block("breech"), block("chase")], connections: [seat("breech", -1), seat("chase", 1)],
    // 2 kg borne 2 m behind the axis holds 10 kg whose centre lies 0.4 m behind it.
    // The support's own height adds no moment to a vertical force.
    physics: { mass: 10, material: "wood", balance: { against: ["breech"], at: {
      about: { part: null }, support: { part: null, offset: { y: -0.7, z: -2 } }, bears: 2,
    } } } };
  const { masses, properties } = compile(gun).model;
  assert.ok(Math.abs(properties!.centerOfMass.z + 0.4) < 1e-12);
  assert.ok(Math.abs(masses.breech! - 7) < 1e-12);
  // 6 kg there puts the centre 1.2 m behind, outside both blocks' centres.
  assert.throws(() => compile({ ...gun, physics: { ...gun.physics!, balance: { against: ["breech"], at: {
    about: { part: null }, support: { part: null, offset: { z: -2 } }, bears: 6,
  } } } }), /Balance plane cannot separate/);
});

test("a flag on its staff weighs its own area, and a thin rim counts as fully as the middle", (): void => {
  const staff: IModelInput["parts"][number] = { id: "staff", mass: 0.5, shape: { type: "box", width: 0.1, height: 3, depth: 0.1 } };
  const sheet = (shape: IModelInput["parts"][number]["shape"], across: "y" | "z" = "y"): IModelInput => ({
    ...panel, joints: [], sites: [], connections: [], physics: { material: "fabric" },
    parts: [staff, { id: "flag", shape, massPer: { squareMetre: 0.2, across } }] });
  const flat = compile(sheet({ type: "box", width: 2, height: 0.01, depth: 3 })).model;
  assert.ok(nclose(flat.masses.flag!, 1.2, 1e-15));
  assert.ok(nclose(flat.properties!.mass, 1.7, 1e-15));
  // The rim is a tenth as thick as the middle. The outline stays 2 by 3.
  const points = [[1, 1.5, 0.001], [0.9, 1.4, 0.01]].flatMap(([x, z, y]) => [-1, 1].flatMap((i) =>
    [-1, 1].flatMap((j) => [-1, 1].map((k) => ({ x: i * x!, y: j * y!, z: k * z! })))));
  assert.ok(nclose(compile(sheet({ type: "convex", points })).model.masses.flag!, 1.2, 1e-14));
  // A hole of 1 by 1 leaves 5 of 6 square metres, spread over the cells around it.
  const holed = compile(sheet({ type: "extrusion", depth: 0.01,
    outer: [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 3 }, { x: 0, y: 3 }],
    holes: [[{ x: 0.5, y: 1 }, { x: 1.5, y: 1 }, { x: 1.5, y: 2 }, { x: 0.5, y: 2 }]],
  }, "z"));
  assert.ok(nclose(holed.model.properties!.mass, 1.5, 1e-14), `${holed.model.properties!.mass}`);
  const rail = compile({ ...panel, joints: [], sites: [], connections: [], physics: { material: "steel" },
    parts: [{ id: "rail", shape: { type: "box", width: 4, height: 0.1, depth: 0.1 }, massPer: { metre: 3, along: "x" } }] });
  assert.ok(nclose(rail.model.masses.rail!, 12, 1e-15));
  assert.throws(() => compile(sheet({ type: "sphere", radius: 1 })), /sheet, a box or a disc/);
  assert.throws(() => compile({ ...panel, joints: [], sites: [], connections: [], physics: { material: "fabric" },
    parts: [{ ...staff, massPer: { metre: 1, along: "y" } }] }), /Conflicting mass/);
});

test("the parts with matter and without mass are named, also below another model", (): void => {
  const sheet: IAutoMovieModelShape = { type: "sheet", outline: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }] };
  const block: IAutoMovieModelShape = { type: "box", width: 1, depth: 1, height: 1 };
  const bare: IModelInput = { ...panel, joints: [], sites: [], connections: [], physics: { density: 2, material: "wood" },
    parts: [{ id: "block", shape: block }, { id: "sheet", shape: sheet }, { id: "print", drawn: true, shape: sheet }] };
  const names = (input: IModelInput): readonly string[] => {
    const record = compile(input);
    const { unweighed } = record;
    assert.deepEqual(modelProduct(record, { type: "unweighed" }), unweighed);
    // No part stands in both tables.
    assert.ok(unweighed.every((id) => !Object.hasOwn(record.model.masses, id)));
    return unweighed;
  };
  assert.deepEqual(names(bare), ["sheet"]);
  // Without any physics nothing is weighed, and a line is no part of this kind.
  assert.deepEqual(names({ ...bare, physics: null, lines: [{ id: "cord", radius: 0.01,
    from: { part: "block" }, to: { part: "block", offset: { y: 2 } } }] }), ["block", "sheet"]);
  // A stated total holds the sheet as well, but not the 3 kg that the sheet states itself.
  const whole: IModelInput = { ...bare, physics: { mass: 12, material: "wood" } };
  assert.deepEqual(names(whole), []);
  assert.deepEqual(names({ ...whole, parts: bare.parts.map((part) => part.id === "sheet" ? { ...part, mass: 3 } : part) }), ["sheet"]);

  const reference = { type: "reference", target: "model", id: "child" } as const;
  const parent = (child: IModelInput, over: Partial<IModelInput>, drawn?: true): IModelInput => ({
    ...bare, id: "parent", parts: [{ id: "held", drawn, shape: { type: "assembly", model: reference } }],
    assemblies: { 0: compile(child) }, ...over,
  });
  const below = (input: IModelInput): readonly string[] => names(input).map((id) => {
    const path: string[] = JSON.parse(id);
    assert.equal(path[0], "held");
    return path[1]!;
  });
  assert.deepEqual(below(parent(bare, {})), ["sheet"]);
  assert.deepEqual(below(parent({ ...bare, physics: null }, {})), ["block", "sheet"]);
  // The mass of the child does not reach a parent without physics.
  assert.deepEqual(below(parent(bare, { physics: null })), ["block", "sheet"]);
  assert.deepEqual(below(parent(bare, {}, true)), []);
});

test("a handle left lighter than its wood is refused by its own volume", (): void => {
  const tool = (mass: number): IModelInput => ({ ...panel, joints: [], sites: [], connections: [],
    physics: { mass, material: "steel" }, parts: [
      { id: "head", mass: 4, shape: { type: "box", width: 0.1, height: 0.1, depth: 0.2 } },
      // 1.6 kg of wood at 800 kg a cubic metre.
      { id: "handle", leastDensity: 800, shape: { type: "box", width: 0.05, height: 0.8, depth: 0.05 } },
    ] });
  assert.ok(nclose(compile(tool(5.7)).model.masses.handle!, 1.7, 1e-14));
  assert.throws(() => compile(tool(5.5)), /handle weighs .* less than 800 kg\/m3/);
});

test("a missing group member cannot silently transfer its weight to a surviving part", (): void => {
  assert.throws(() => compile({ ...panel, physics: {
    material: "wood", mass: 12, shares: [{ parts: ["leaf", "absent"], mass: 12 }],
  } }), /distinct declared parts/);
  assert.throws(() => compile({ ...panel, physics: { material: "wood", mass: Number.MAX_VALUE },
    connections: [{ child: { part: "leaf" }, parent: { part: null, offset: { x: 2 } } }],
  }), /first moment/);
});

test("an authored joint carries its colliders, sites and mass in a single link frame", (): void => {
  const record = compile({ ...panel, rig: { root: "post" }, parts: [...panel.parts, POST],
    joints: [{ id: "hinge", kind: "hinge", at: { part: null, offset: { x: 0.25 } }, carries: ["leaf"], travel: 90 }] });
  const entity = record.model.entity!;
  assert.deepEqual(entity.bodies.map((body) => body.link), ["hinge"]);
  const links = modelProduct(record, { type: "restLinks" }) as IAutoMovieModelProducts["restLinks"];
  assert.ok(links && nclose(links.hinge!.position.x, 0.25, 1e-6));
  assert.equal(modelProduct(compile(panel), { type: "restLinks" }), null);
  const body = entity.bodies[0]!;
  assert.ok(body.body);
  assert.equal(body.body.mass, 12);
  assert.equal(body.body.centerOfMass!.x, 0.75);
  assert.equal(body.shapes[0]!.transform.position.x, 0.75);
  assert.equal(entity.sites.find((site) => site.id === "pull")!.affordance.frame.translation.x, 1.75);
});

test("an end that folds bends its chain away from where the fold carries its site", (): void => {
  const reach = (rig: IAutoMovieModelRig) => modelResult("model.assembly", (issues) =>
    assembleModel({ ...panel, sites: [], rig }, (shape, physical, index) =>
      issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]), issues));
  const tip: IAutoMovieModelRig.ISite = { id: "tip", at: { part: "leaf", align: { x: "max" } } };
  for (const direction of [1, -1] as const) {
    const { success, value } = reach({ sites: [tip], ends: [{ id: "reach", from: "root", site: "tip", bend: { type: "fold", joint: "hinge", direction } }] });
    assert.ok(success);
    const [end] = value.statedRig!.ends!;
    assert.ok(end?.bend?.type === "travel");
    assert.equal(end.bend.joint, "hinge");
    // A positive turn about Y carries a point ahead along X to -Z, so the joint goes to +Z.
    assert.ok(vclose(end.bend.direction, { x: 0, y: 0, z: direction }, 1e-12));
  }
  // A joint that is not there leaves the bend to the rest values and is told.
  const lost = reach({ sites: [tip], ends: [{ id: "reach", from: "root", site: "tip", bend: { type: "fold", joint: "elbow", direction: 1 } }] });
  assert.ok(!lost.success);
  assert.deepEqual(lost.errors.map(({ segments }) => segments), [["rig", "ends", 0, "bend", "joint"]]);
  assert.deepEqual(lost.value!.statedRig!.ends, [{ id: "reach", from: "root", site: "tip" }]);
});

test("a stated site stands on the link that carries its part, and on the root elsewhere", (): void => {
  const site = (id: string, at: IAutoMovieModelRig.ISite["at"]): IAutoMovieModelRig.ISite =>
    ({ id, at, surface: { type: "point" } });
  const stated = (sites: readonly IAutoMovieModelRig.ISite[]): IModelInput => ({ ...panel, sites: [],
    joints: [{ id: "hinge", kind: "hinge", at: { part: null, offset: { x: 0.25 }, turn: { z: 90 } }, carries: ["leaf"], travel: 90 }],
    rig: { sites } });
  const edge = site("edge", { part: "leaf", align: { x: "max" } });
  const sill = site("sill", { part: null, offset: { x: 1, z: 3 } });
  const record = compile(stated([edge, sill]));
  const rig = modelProduct(record, { type: "statedRig" }) as IAutoMovieModelProducts["statedRig"];
  const [moved, fixed] = rig!.sites!;
  assert.ok(moved!.on.type === "link" && fixed!.on.type === "link");
  assert.equal(moved!.on.id, "hinge");
  // The leaf ends at 2 m, which is 1.75 m from the hinge along the hinge's turned axes.
  const { x, y, z } = moved!.on.frame.position;
  assert.ok(Math.hypot(x, y + 1.75, z) < 1e-12);
  assert.equal(fixed!.on.id, "root");
  const at = fixed!.on.frame.position;
  assert.ok(Math.hypot(at.x - 1, at.y, at.z - 3) < 1e-12);
  assert.notEqual(modelKey(compile(stated([edge]))), modelKey(record));
  assert.equal(modelProduct(compile(panel), { type: "statedRig" }), null);
  const twice = modelAttempt("model.assembly", () => compile(stated([edge, edge])));
  assert.ok(!twice.success);
  assert.deepEqual(twice.errors.map((error) => error.segments), [["rig", "sites", 1, "id"]]);
  const lost = modelAttempt("model.assembly", () => compile(stated([sill, site("lost", { part: "absent" })])));
  assert.ok(!lost.success);
  assert.deepEqual(lost.errors[0]!.segments, ["rig", "sites", 1, "at"]);
});

test("a light rides the joint of its part and shines along its anchor, also in a nested model", (): void => {
  const lit: IModelInput = { ...panel,
    joints: [{ id: "hinge", kind: "hinge", at: { part: null, offset: { x: 0.25 } }, carries: ["leaf"], travel: 90 }],
    lights: [{ id: "bulb", type: "point", color: { r: 1, g: 1, b: 1, a: null, hex: null }, intensity: 5, range: 0,
      at: { part: "leaf", align: { x: "max" } } }],
    outputs: [{ channel: "glow", factor: 2, to: { type: "light", light: "bulb", property: "emission" } }],
    rig: { channels: [{ id: "glow", unit: "1", range: null, rest: 0 }],
      couplings: [{ type: "loop", id: "tie", a: "hinge", b: "root", hold: {} }] } };
  const child = compile(lit);
  const [row] = child.scene.lights!;
  assert.equal(row!.link, "hinge");
  // The leaf ends at 2 m, which is 1.75 m from the hinge.
  const { translation, rotation } = row!.light.transform;
  assert.ok(Math.hypot(translation.x - 1.75, translation.y, translation.z) < 1e-12);
  const way = rotateVector(rotation, { x: 0, y: 0, z: -1 });
  assert.ok(Math.hypot(way.x, way.y - 1, way.z) < 1e-12);
  const parent = compile({ ...panel, joints: [], sites: [], assemblies: { 0: child },
    physics: { material: "wood" },
    parts: [{ id: "unit", shape: { type: "assembly", model: { type: "reference", target: "model", id: "panel" } } }],
    connections: [{ parent: { part: null, offset: { x: 3 } }, child: { part: "unit" } }] });
  const id = (name: string): string => JSON.stringify(["unit", name]);
  assert.equal(parent.scene.lights![0]!.link, id("hinge"));
  assert.deepEqual(parent.scene.outputs, [{ channel: id("glow"), factor: 2, to: { type: "light", light: id("bulb"), property: "emission" } }]);
  const rig = modelProduct(parent, { type: "statedRig" }) as IAutoMovieModelProducts["statedRig"];
  assert.deepEqual(rig!.channels!.map((channel) => channel.id), [id("glow")]);
  assert.deepEqual(rig!.couplings, [{ type: "loop", id: id("tie"), a: id("hinge"), b: "root", hold: {} }]);
  const lost = modelAttempt("model.assembly", () => compile({ ...lit, lights: [] }));
  assert.ok(!lost.success);
  assert.deepEqual(lost.errors.map((error) => error.segments), [["outputs", 0, "to", "light"]]);
  const [glow] = lit.outputs!;
  const reach = { type: "light", light: "bulb", property: "range" } as const;
  assert.deepEqual(compile({ ...lit, outputs: [{ ...glow!, rest: 0 }, glow!] }).scene.outputs, [{ ...glow!, rest: 0 }, glow!]);
  for (const outputs of [[{ ...glow!, rest: 0 }, { ...glow!, rest: 1 }], [glow!, { ...glow!, rest: -1 }], [glow!, { ...glow!, rest: 0, to: reach }]]) {
    const told = modelAttempt("model.assembly", () => compile({ ...lit, outputs }));
    assert.ok(!told.success);
    assert.deepEqual(told.errors.map((error) => error.segments), [["outputs", 1, "rest"]]);
  }
});

test("a loose part of a nested model names the parts that it is and carries as they are named there", (): void => {
  const child = compile({ ...panel, joints: [], sites: [],
    rig: { loose: [{ type: "cord", id: "rope", closed: false, radius: 0.01, density: 0.1, stretch: null, bend: 0, twist: 0, material: "hemp",
      rest: new Float64Array([0, 0, 0, 1, 0, 0]), fixed: [], parts: ["leaf"], carries: [{ part: "leaf", points: [{ index: 1, weight: 1 }] }] }] } });
  const parent = compile({ ...panel, joints: [], sites: [], assemblies: { 0: child },
    physics: { material: "wood" },
    parts: [{ id: "unit", shape: { type: "assembly", model: { type: "reference", target: "model", id: "panel" } } }],
    connections: [{ parent: { part: null }, child: { part: "unit" } }] });
  const [rope] = parent.statedRig!.loose!;
  assert.ok(rope!.type === "cord");
  const leaf: string = JSON.stringify(["unit", "leaf"]);
  assert.deepEqual([rope.parts, rope.carries!.map(({ part }) => part)], [[leaf], [leaf]]);
});

test("a contact fit keeps the overlap below one tick of a projected endpoint", () => {
  for (const extra of [0, 2 ** -54, -(2 ** -55)]) {
    const built = compile({
      ...panel, joints: [], sites: [],
      parts: [
        { id: "leaf", shape: { type: "sphere", radius: 1 } },
        { id: "pin", shape: { type: "sphere", radius: 0.25 + extra } },
      ],
      connections: [
        { parent: { part: null }, child: { part: "leaf" } },
        { parent: { part: "leaf", offset: { x: 1.25 } }, child: { part: "pin" } },
      ],
      fits: [{ parts: ["leaf", "pin"], contact: { x: 1, y: 0, z: 0 } }],
    });
    assert.equal(built.scene.fits![0]!.depth, Math.max(0, extra));
  }
});

test("a contact fit measures every placed cell along the first element's own axis at rest", () => {
  const contact = { x: 0, y: 4, z: 0 };
  const setup = (rotation: number, lift: number): IModelInput => ({
    ...panel, joints: [], sites: [],
    parts: [...panel.parts, { id: "roll", shape: {
      type: "tube", segments: 8, stations: [
        { y: -1, outer: 0.5 }, { y: 0, outer: 0.25 }, { y: 1, outer: 0.25 },
      ],
    } }],
    connections: [
      { parent: { part: null, turn: { z: rotation } }, child: { part: "leaf" } },
      { parent: { part: "leaf", offset: { y: 1.5 + lift }, turn: { x: 30 } }, child: { part: "roll" } },
    ],
    fits: [{ parts: ["leaf", "roll"], contact }],
  });
  for (const angle of [0, 37, 90]) {
    for (const lift of [0.75, 2]) {
      const built = compile(setup(angle, lift));
      const [fit] = built.scene.fits!;
      assert.equal(built.scene.fits!.length, 1);
      assert.deepEqual(fit!.parts, ["leaf", JSON.stringify(["roll", 0]), JSON.stringify(["roll", 1])]);
      assert.ok(!("contact" in fit!));
      // The lower rim reaches below the roll's middle by cos(30) + 0.5 sin(30).
      const depth = Math.max(0, Math.sqrt(3) / 2 + 0.25 - lift);
      assert.ok(Math.abs(fit!.depth! - depth) < 1e-12);
    }
  }
  const input = setup(0, 1);
  for (const bad of [
    { parts: ["leaf", "roll"], depth: 1, contact },
    { parts: ["leaf", "roll"], contact: { x: 0, y: 0, z: 0 } },
    { parts: ["leaf"], contact }, { parts: ["roll", "roll"], contact },
    { parts: ["leaf", "roll", "leaf"], contact },
  ]) {
    const failed = modelAttempt("model.assembly", () => compile({ ...input, fits: [bad] }));
    assert.ok(!failed.success);
    assert.deepEqual(failed.errors.map(({ segments }) => segments), [["fits", 0, "contact"]]);
  }
});

test("a fit reaches the scene by part id, also from a nested model, and a lost name is told", (): void => {
  const fitted: IModelInput = { ...panel, joints: [], sites: [],
    parts: [...panel.parts, { id: "pin", shape: { type: "sphere", radius: 0.1 } }],
    connections: [...panel.connections, { parent: { part: null }, child: { part: "pin" } }],
    fits: [{ parts: ["leaf", "pin"], depth: 0.1 }, { parts: ["leaf", "pin"] }] };
  const child = compile(fitted);
  assert.deepEqual(child.scene.fits, [{ parts: ["leaf", "pin"], depth: 0.1 }, { parts: ["leaf", "pin"] }]);
  const parent = compile({ ...panel, joints: [], sites: [], assemblies: { 0: child },
    physics: { material: "wood" },
    connections: [{ parent: { part: null }, child: { part: "unit" } }],
    parts: [{ id: "unit", shape: { type: "assembly", model: { type: "reference", target: "model", id: "panel" } } }] });
  const id = (name: string): string => JSON.stringify(["unit", name]);
  assert.deepEqual(parent.scene.fits, [{ parts: [id("leaf"), id("pin")], depth: 0.1 }, { parts: [id("leaf"), id("pin")] }]);
  for (const [fit, segments] of [
    [{ parts: ["leaf", "bolt"], depth: 0.1 }, ["fits", 0, "parts", 1]],
    [{ parts: ["leaf", "pin"], depth: -1 }, ["fits", 0, "depth"]],
  ] as const) {
    const lost = modelAttempt("model.assembly", () => compile({ ...fitted, fits: [fit] }));
    assert.ok(!lost.success);
    assert.deepEqual(lost.errors.map((error) => error.segments), [segments]);
  }
});

test("a model of parts makes no whole rig of its own", (): void => {
  assert.throws(() => modelProduct(compile(panel), { type: "rig" } as Parameters<typeof modelProduct>[1]), /No evidence for rig/);
});

test("every named material answers with its record, and a part's own friction stays apart from it", (): void => {
  const felt: IAutoMovieModelSubstance = { id: "felt pad", friction: [{ against: "wood", static: 0.4, kinetic: 0.3, source: "test" }] };
  const pair = { against: "wood", static: 0.9, kinetic: 0.8, source: "worn" } as const;
  const leaf = panel.parts[0]!;
  const record = compile({ ...panel, parts: [{ ...leaf, surface: "rubber", friction: [pair] }, { ...leaf, id: "pad", surface: felt }] });
  const substances = modelProduct(record, { type: "substances" }) as IAutoMovieModelProducts["substances"];
  assert.deepEqual(Object.keys(substances).sort(compareCodeUnits), ["felt pad", "rubber"]);
  assert.deepEqual(substances["felt pad"], felt);
  assert.equal(substances.rubber!.id, "rubber");
  assert.ok(substances.rubber!.friction!.length > 0);
  assert.deepEqual(modelProduct(record, { type: "frictions" }), { leaf: [pair] });
});

test("a transfer tests the full convex path, even when both endpoints miss a closing door", (): void => {
  const record = compile({ ...panel, sites: [...panel.sites, {
    id: "shelf", width: 1, height: 2, depth: 1, retention: "lid-closed", gate: "hinge",
    at: { part: null, offset: { x: 1, z: -2 } },
  }] });
  const reader = modelReader(record, { tables: ["cavity"], sites: ["shelf"] });
  const pose = { rotation: identity().rotation, position: { x: 0, y: 0.25, z: 0 } };
  const request = {
    type: "cavity", state: {}, id: "shelf", transfer: { x: 0, y: 0, z: 4 },
    load: { id: "ball", pose, shapes: [{ kind: "sphere", radius: 0.25, id: "rubber", material: "rubber",
      transform: { position: identity().translation, rotation: identity().rotation } }] },
  } satisfies IAutoMovieModelCavityRequest;
  const [fits, blocked, clear, wide] = reader.batch([
    { ...request, transfer: null }, request, { ...request, state: { hinge: [90] } },
    { ...request, transfer: null, load: { ...request.load, pose: { ...pose, position: { x: 1, y: 0.25, z: 1 } } } },
  ]);
  assert.ok(fits.success && !blocked.success && clear.success && !wide.success);
  assert.deepEqual(fits.value.room, { width: 0.25, depth: 0.25, height: 1.5 });
  assert.deepEqual(wide.errors.map((item) => item.segments.at(-1)), ["width", "depth"]);
  // The room is told beside what does not fit, and a way that is barred changes none of it.
  assert.deepEqual(wide.value!.room, { width: -0.75, depth: -0.75, height: 1.5 });
  assert.deepEqual(blocked.value!.room, fits.value.room);
  assert.deepEqual(blocked.errors.map((item) => item.kind), ["contact"]);
});

test("physical extent excludes decorative geometry and names a missing collider", (): void => {
  const record = compile({ ...panel, parts: [...panel.parts,
    { id: "mark", drawn: true, shape: { type: "sphere", radius: 4 } }] });
  assert.equal(record.model.entity, null);
  assert.equal(record.sites.find((site) => site.id === "pull")!.link, "hinge");
  const reader = modelReader(record, { tables: ["extent"], sites: [] });
  const request = { type: "extent", state: {}, parts: null, along: { x: 1, y: 0, z: 0 } } as const;
  const [mixed, solid, missing, long] = reader.batch([
    request, { ...request, geometry: "solids" }, { ...request, geometry: "solids", parts: ["leaf", "mark"] },
    { ...request, along: { x: 3, y: 0, z: 0 } },
  ]);
  assert.ok(mixed.success && solid.success && !missing.success);
  assert.equal(mixed.value.max, 4);
  assert.equal(solid.value.max, 2);
  assert.match(missing.errors[0]!.reason, /mark/);
  assert.equal(missing.value!.max, 2);
  assert.ok(!long.success);
  assert.deepEqual(long.value, mixed.value);
});

test("drop and rise supply one normal speed ratio to the assembly and its moving link", (): void => {
  const bounce = (rise: number): IModelRecord => compile({ ...panel, rig: { root: "post" }, parts: [...panel.parts, POST],
    physics: { mass: 12, material: "wood", restitution: { type: "rebound", drop: 2, rise } } });
  const value = bounce(0.5);
  assert.equal(value.model.restitution, 0.5);
  assert.equal(value.scene.body!.restitution, 0.5);
  assert.equal(value.model.entity!.bodies[0]!.body!.restitution, 0.5);
  assert.ok(!modelAttempt("model.assembly", () => bounce(2.01)).success);
  assert.equal(bounce(0).model.restitution, 0);
});

test("one scale grounds a slanted sole and excludes the hemispheres from the anchor span", (): void => {
  const record = compile({ ...panel, connections: [], sites: [],
    unknowns: [{ id: "scale", min: 0.1, max: 10, start: 1 }],
    equations: [{ type: "on", of: { part: "b", align: { y: "max", z: "max" } }, plane: { part: null } }],
    parts: [
      { id: "a", density: 0, shape: { type: "strut", round: true, radius: 0.1,
        from: { part: null, offset: { y: 2.06 } },
        to: { part: null, offset: { y: 2.06 }, axes: "model",
          moves: [{ by: "scale", slide: { x: 0, y: -0.6, z: 0 } }] } } },
      { id: "b", shape: { type: "strut", radius: 0.1, from: { part: "a", align: { y: "max" } },
        to: { part: "a", align: { y: "max" }, axes: "model",
          moves: [{ by: "scale", slide: { x: 0, y: -0.4, z: 0.3 } }] } } },
    ],
    joints: [{ id: "a", kind: "ball", at: { part: "a", align: { y: "min" } }, carries: ["a"],
      lateral: { x: 1, y: 0, z: 0 }, rides: null,
      flexion: { least: -10, most: 20, from: { x: 0, y: -1, z: 0 } } },
    { id: "b", kind: "ball", at: { part: "b", align: { y: "min" } }, carries: ["b"],
      lateral: { x: 1, y: 0, z: 0 }, rides: "a",
      flexion: { least: -150, most: 0, from: "above" } }],
  });
  const entity = record.model.entity!;
  assert.equal(entity.bodies[0]!.body, null);
  assert.equal(entity.bodies[0]!.shapes.length, 1);
  assert.equal(entity.bodies[1]!.body!.mass, 12);
  assert.ok(Math.abs(record.joints[1]!.rest.translation.y - 1.2) < 1e-12);
  const range = record.joints[1]!.axes[0]!.range!;
  assert.ok(Math.abs(range[1] - Math.atan2(3, 4) * 180 / Math.PI) < 1e-12);
  assert.ok(Math.abs(range[1] - range[0] - 150) < 1e-12);
  const reader = modelReader(record, { tables: ["extent"], sites: [] });
  const sole = reader.read({ type: "extent", parts: ["b"], state: {}, along: { x: 0, y: 1, z: 0 } });
  assert.ok(sole.success && Math.abs(sole.value.min) < 1e-12);
});

test("a repeated handle follows the same course frame as its post and preserves explicit ids", (): void => {
  const record = compile({ ...panel, sites: [], joints: [], connections: [],
    parts: [{ id: "platform", shape: { type: "box", width: 4, height: 1, depth: 4 } }, {
      id: "bar", shape: { type: "strut", radius: 0.05, from: { part: null, offset: { z: 1 } },
        to: { part: null, offset: { z: 1, y: 1 } } },
    }], repeats: [{ parts: ["bar"], separator: "", tail: "Post", count: 4,
      course: { type: "circle" }, at: { part: "platform", align: { y: "max" } },
      sites: [{ id: "bar", at: { part: null, offset: { z: 1, y: 0.5 } } }],
    }],
  });
  assert.deepEqual(record.model.parts.map((p) => p.id), ["platform", "bar0Post", "bar1Post", "bar2Post", "bar3Post"]);
  for (const [i, site] of record.model.affordances.entries()) {
    assert.equal(site.id, "bar" + i);
    assert.deepEqual(site.frame.translation, record.model.parts[i + 1]!.transform!.translation);
    assert.equal(site.frame.translation.y, 1);
  }
  assert.ok(Math.abs(record.model.affordances[1]!.frame.translation.x - 1) < 1e-12);
});

test("an open line omits the final rail, retains its last post and resolves per-copy mass", (): void => {
  const record = compile({ ...panel, joints: [], connections: [], physics: { material: "steel" },
    sites: [{ id: "last", at: { part: "post", copy: "last" } }],
    parts: [{ id: "post", shape: { type: "box", width: 0.1, height: 0.5, depth: 0.1 } }, {
      id: "rail", shape: { type: "strut", radius: 0.05, from: { part: "post" }, to: { part: "post", copy: "next" } },
    }], repeats: [{ parts: ["post", "rail"], first: 1, step: 2, mass: 3,
      course: { type: "line", along: "x", align: "center", length: 4 }, spacing: { most: 2 } }],
  });
  assert.deepEqual(record.model.parts.map((p) => p.id), ["post-1", "post-3", "post-5", "rail-1", "rail-3"]);
  assert.equal(record.model.affordances[0]!.frame.translation.x, 2);
  assert.ok(Math.abs(record.model.properties!.mass - 9) < 1e-12);
});

test("copies stand on a list of places and fill its first ones where fewer are asked for", (): void => {
  const filled = (count?: number): IModelRecord => compile({ ...panel, joints: [], connections: [],
    parts: [{ id: "block", shape: { type: "box", width: 4, height: 1, depth: 4 } }], sites: [],
    repeats: [{ first: 1, ...(count !== undefined && { count }), sites: [{ id: "slot", at: { part: null, offset: { y: 0.5 } } }],
      course: { type: "places", places: [
        { part: "block", align: { y: "max" }, offset: { x: -1 } }, { part: null, offset: { y: 3 }, turn: { z: 90 } }, { part: null },
      ] } }] });
  const slots = filled(2).model.affordances;
  assert.deepEqual(slots.map((site) => site.id), ["slot1", "slot2"]);
  assert.deepEqual(slots[0]!.frame.translation, { x: -1, y: 1, z: 0 });
  // The second place lies on its side, so half a metre up it is half a metre toward -X.
  const { x, y, z } = slots[1]!.frame.translation;
  assert.ok(Math.hypot(x + 0.5, y - 3, z) < 1e-12);
  assert.equal(filled().model.affordances.length, 3);
  assert.throws(() => filled(4), /4 copies need as many places, not 3/);
});

test("a coat declared before its carrier shares the bind and has no independent mass or joint", (): void => {
  const input: IModelInput = {
    ...panel, connections: [], sites: [], joints: [], parts: [
      { id: "coat", shape: { type: "skin", tubes: [{ type: "chain", sides: 8,
        bars: [{ part: "bar", across: 0.2, along: 0.3 }] }] } },
      { id: "bar", shape: { type: "strut", radius: 0.1, from: { part: null, offset: { x: 2 } },
        to: { part: null, offset: { x: 2, y: 3 } } } },
    ],
  };
  const { model, solids } = compile(input);
  const [coat, carrier] = model.parts;
  assert.ok(coat?.geometry.type === "mesh" && carrier);
  assert.deepEqual(coat.geometry.mesh.skin?.joints, ["bar"]);
  assert.deepEqual(coat.geometry.mesh.skin?.binds, [carrier.transform]);
  assert.deepEqual(coat.transform, identity());
  assert.deepEqual(Object.keys(solids), ["bar"]);
  assert.deepEqual(Object.keys(model.masses), ["bar"]);
  // A model that is moved takes its coat along.
  const drawn: readonly number[] = Array.from(coat.geometry.mesh.positions);
  const before = carrier.transform!.translation;
  // It stands on the ground already, and its bar lies more than a metre from its origin.
  for (const [moved, far] of [[{ stands: true }, 0], [{ origin: { part: "bar" } }, 1]] as const) {
    const [skin, bar] = compile({ ...input, ...moved }).model.parts;
    assert.ok(skin?.geometry.type === "mesh" && bar?.transform);
    assert.deepEqual(skin.geometry.mesh.skin?.binds, [bar.transform]);
    const { x, y, z } = bar.transform.translation;
    assert.ok(Math.hypot(x - before.x, y - before.y, z - before.z) >= far);
    const way: readonly number[] = [x - before.x, y - before.y, z - before.z];
    assert.equal(skin.geometry.mesh.positions.length, drawn.length);
    for (const [k, value] of Array.from(skin.geometry.mesh.positions).entries())
      assert.ok(Math.abs(value - drawn[k]! - way[k % 3]!) <= 1e-12, `number ${k} is ${value}`);
  }
  assert.throws(() => compile({ ...input, joints: [
    { id: "elbow", kind: "hinge", at: { part: "bar" }, travel: 60, carries: ["coat"] },
  ] }), /coat/);
});

test("a mesh read preserves triangle order and rotates normals independently of translation", (): void => {
  const reader = modelReader(compile(panel), { tables: ["mesh"], sites: [] });
  const [rest, missing, posed] = reader.batch([
    { type: "mesh", part: "leaf", state: {} },
    { type: "mesh", part: "missing", state: {} },
    { type: "mesh", part: "leaf", state: { hinge: [90] } },
  ]);
  assert.ok(rest.success && !missing.success && posed.success);
  const a = rest.value.mesh;
  const b = posed.value.mesh;
  assert.deepEqual(a.indices, b.indices);
  assert.ok(a.normals && b.normals);
  assert.equal(Math.min(...a.positions.filter((_, i) => i % 3 === 0)), 0);
  for (let i: number = 0; i < a.positions.length; i += 3) {
    assert.ok(Math.abs(b.positions[i]! - a.positions[i + 2]!) < 1e-14);
    assert.ok(Math.abs(b.positions[i + 2]! + a.positions[i]!) < 1e-14);
    assert.ok(Math.abs(b.normals[i]! - a.normals[i + 2]!) < 1e-14);
    assert.ok(Math.abs(b.normals[i + 2]! + a.normals[i]!) < 1e-14);
  }
  a.positions[0] = NaN;
  a.indices?.reverse();
  const again = reader.read({ type: "mesh", part: "leaf", state: {} });
  assert.ok(again.success && Number.isFinite(again.value.mesh.positions[0]));
  assert.deepEqual(again.value.mesh.indices, b.indices);
});

test("two followers of one table's leader agree and a reversible one uses the same prepared table", (): void => {
  // Two wheels a metre to either side of an axle turn about one centre on another 3 m behind it.
  const table = (offset: number) => Array.from({ length: 71 }, (_, i) => {
    const mean = (i - 35) * Math.PI / 180;
    return { leader: 10 * (i - 35), follower: Math.atan(Math.tan(mean) / (1 - offset / 3 * Math.tan(mean))) * 180 / Math.PI };
  });
  const record = compile({ ...panel, joints: [
    { id: "outer", kind: "hinge", at: { part: null }, carries: [] },
    { id: "wheel", kind: "hinge", at: { part: null }, carries: [], travel: 350, reverse: 350 },
    { id: "inner", kind: "hinge", at: { part: null }, carries: ["leaf"] },
  ], rig: { couplings: [
    { type: "table", id: "left", leader: { of: "wheel" }, follower: { of: "outer" }, rows: table(-1), holds: true },
    { type: "table", id: "right", leader: { of: "wheel" }, follower: { of: "inner" }, rows: table(1) },
  ] } });
  const reader = modelReader(record, { tables: ["state"], sites: [] });
  const result = reader.read({ type: "state", state: { wheel: [300] } });
  assert.ok(result.success);
  const { inner, outer } = result.value.state;
  assert.ok(inner && outer);
  const centre = (angle: number): number => 3 / Math.tan(angle * Math.PI / 180);
  assert.ok(Math.abs(centre(outer[0]!) - centre(inner[0]!) - 2) < 1e-12);
  // The first of two drives of one wheel holds, and one that cannot drive is left out.
  const twice = reader.read({ type: "state", state: { wheel: [300], inner } });
  assert.ok(!twice.success);
  assert.deepEqual(twice.value, result.value);
  assert.deepEqual(twice.errors.map(({ segments }) => segments), [["state", "inner"]]);
  const led = reader.read({ type: "state", state: { outer } });
  assert.ok(!led.success);
  assert.deepEqual(led.value!.state.wheel, [0]);
  assert.deepEqual(led.errors.map(({ reason }) => reason), ["Drive wheel instead of outer"]);
  assert.deepEqual(reader.read({ type: "state", state: { inner } }), result);
});

test("a rib sets its runner's travel and a passing lip stays closed to the crossing", (): void => {
  const record = compile({ ...panel, parts: [...panel.parts, { id: "stem", shape: { type: "sphere", radius: 0.1 } }], joints: [
    { id: "runner", kind: "slider", at: { part: null }, carries: ["stem"] },
    { id: "rib", kind: "hinge", at: { part: null }, carries: ["leaf"], travel: 90 },
    { id: "lip", kind: "hinge", at: { part: null }, carries: [], travel: 60 },
  ], rig: { couplings: [
    { type: "linkage", id: "stretcher", leader: { of: "runner" }, follower: { of: "rib" },
      point: { part: "leaf", align: { x: "min" }, offset: { x: -3 } }, against: { part: "stem", offset: { x: -8 } } },
    { type: "passing", id: "parting", leader: { of: "runner" }, follower: { of: "lip" }, point: { part: "stem" },
      plane: { part: null, offset: { x: 1 }, turn: { z: -90 } }, over: 2 },
  ] } });
  const reader = modelReader(record, { tables: ["state"], sites: [] });
  const stroke = reader.joints[0]!.axes[0]!.range!;
  assert.ok(stroke[0] === 0 && Math.abs(stroke[1] - 4) < 1e-12, stroke.join(", "));
  const open = reader.read({ type: "state", state: { rib: [90] } });
  assert.ok(open.success);
  assert.equal(open.value.state.runner![0], stroke[1]);
  const middle = reader.read({ type: "state", state: { runner: [2] } });
  assert.ok(middle.success && middle.value.state.lip![0] === 30);
});

test("a rising bar picks up each hanging slat in turn, and the last slat's stop limits the whole stack", (): void => {
  const slat = (id: string, y: number): IModelInput["connections"][number] =>
    ({ parent: { part: null, offset: { y } }, child: { part: id } });
  const rise = { y: 0, z: 90 };
  const blind = (top: object, lift: object = {}, gap: number = 0.1): IModelInput => ({ ...panel, sites: [],
    parts: ["bar", "low", "high"].map((id) => ({ id, shape: { type: "box", width: 1, depth: 0.1, height: 0.02 } })),
    connections: [slat("bar", 1), slat("low", 1.5), slat("high", 2)],
    joints: [
      { id: "lift", kind: "slider", at: { part: "bar", turn: rise }, carries: ["bar"], rides: null, ...lift },
      { id: "cord", kind: "slider", at: { part: null }, carries: [] },
      { id: "lowLift", kind: "slider", at: { part: "low", turn: rise }, carries: [], rides: null },
      // The slat itself hangs from a hinge on the sliding joint.
      { id: "tilt", kind: "hinge", at: { part: "low" }, carries: ["low"], rides: "lowLift", travel: 80 },
      { id: "highLift", kind: "slider", at: { part: "high", turn: rise }, carries: ["high"], rides: null, ...top },
    ], rig: { couplings: [
      geared("cord", "lift", 1),
      { type: "pickup", id: "first", leader: { of: "lift" }, follower: { of: "lowLift" },
        point: { part: "bar" }, against: { part: "low" }, gap: 0.1 },
      { type: "pickup", id: "second", leader: { of: "lowLift" }, follower: { of: "highLift" },
        point: { part: "low" }, against: { part: "high" }, gap },
    ] } });
  const stop = { travel: { point: { part: "high" }, plane: { part: null, offset: { y: 2.4 } } } };
  const record = compile(blind(stop));
  const reader = modelReader(record, { tables: ["state"], sites: [] });
  const travels = (lift: number): number[] => {
    const read = reader.read({ type: "state", state: { lift: [lift] } });
    assert.ok(read.success);
    return ["cord", "lowLift", "highLift"].map((id) => read.value.state[id]![0]!);
  };
  const near = (actual: readonly number[], expected: readonly number[]): void => {
    for (const [i, value] of expected.entries()) assert.ok(Math.abs(actual[i]! - value) < 1e-12);
  };
  // Each gap of 0.5 m closes to 0.1 m, and the last slat rises 0.4 m to its stop.
  near(record.joints[0]!.axes[0]!.range!, [0, 1.2]);
  near(travels(0.3), [0.3, 0, 0]);
  near(travels(0.6), [0.6, 0.2, 0]);
  near(travels(1.2), [1.2, 0.8, 0.4]);
  // A bar stopped before the second slat leaves that one hanging.
  const short = modelReader(compile(blind({}, { travel: 0.6 })), { tables: ["state"], sites: [] })
    .read({ type: "state", state: { lift: [0.6] } });
  assert.ok(short.success);
  near([short.value.state.lowLift![0]!, short.value.state.highLift![0]!], [0.2, 0]);
  assert.throws(() => compile(blind({})), /Missing travel at either end of the stack/);
  assert.throws(() => compile(blind({ ...stop, at: { part: "high" } })), /must slide in one direction|slides away/);
  assert.throws(() => compile(blind(stop, {}, 0.6)), /rests past the place/);
  assert.throws(() => compile(blind({ ...stop, rides: "lowLift" })), /must ride its own joint/);
});

test("a turn follows from the arc of a point, and a follower goes its stated way within that stroke", (): void => {
  const gun = (way: { readonly travel?: number }, travel?: number): IModelInput => ({ ...panel, joints: [
    // A point 0.05 m off the axis goes a quarter of its circle.
    { id: "hammer", kind: "hinge", at: { part: null }, carries: ["leaf"], travel: { arc: 0.025 * Math.PI, radius: 0.05 } },
    { id: "drum", kind: "hinge", at: { part: null }, carries: [], ...(travel !== undefined && { travel }) },
  ], rig: { couplings: [{ type: "stroke", id: "pawl", leader: { of: "hammer" }, follower: { of: "drum" }, ...way }] } });
  const drum = (input: IModelInput, hammer: number): number => {
    const read = modelReader(compile(input), { tables: ["state"], sites: [] }).read({ type: "state", state: { hammer: [hammer] } });
    assert.ok(read.success);
    return read.value.state.drum![0]!;
  };
  const chamber: IModelInput = gun({ travel: 60 }, 360);
  assert.ok(Math.abs(compile(chamber).joints[0]!.axes[0]!.range![1] - 90) < 1e-12);
  assert.ok(Math.abs(drum(chamber, 45) - 30) < 1e-12);
  assert.ok(Math.abs(drum(gun({}, 24), 45) - 12) < 1e-12);
  assert.throws(() => compile(gun({})), /needs the whole travel of hammer and its own way/);
  assert.throws(() => compile({ ...panel, joints: [
    { id: "bolt", kind: "slider", at: { part: null }, carries: ["leaf"], travel: { arc: 0.1, radius: 0.05 } },
  ] }), /has no arc/);
});

test("a valve, a joystick and a slide along a slanted way are declared by their axis and range alone", (): void => {
  const slant = { x: 0, y: 1, z: 1 };
  const record = compile({ ...panel, parts: [...panel.parts, { id: "stick", shape: { type: "sphere", radius: 0.1 } }], joints: [
    { id: "valve", kind: "hinge", label: "valve", at: { part: null }, carries: [], travel: 720 },
    { id: "stick", kind: "ball", at: { part: null }, carries: ["stick"], lateral: { x: 1, y: 0, z: 0 },
      flexion: { least: -20, most: 20 }, abduction: { least: -20, most: 20 }, twist: { least: 0, most: 0 } },
    { id: "slide", kind: "slider", axis: slant, at: { part: null }, carries: ["leaf"], travel: 1 },
  ] });
  const [valve, stick, slide] = record.joints;
  assert.deepEqual(valve!.axes[0]!.range, [0, 720]);
  assert.deepEqual(stick!.axes.map(({ range }) => range), [[-20, 20], [-20, 20], [0, 0]]);
  const { x, y, z } = slide!.axes[0]!.direction;
  assert.ok(x === 0 && Math.abs(y - Math.SQRT1_2) < 1e-15 && Math.abs(z - Math.SQRT1_2) < 1e-15);
  assert.throws(() => compile({ ...panel, joints: [{ ...panel.joints[0]!, axis: { x: 0, y: 0, z: 0 } } as IModelInput["joints"][number]] }),
    /has no length, so it moves as one that states none/);
});

test("a joint ends the other way where a point it moves meets a plane", (): void => {
  const range = (joint: object): readonly [number, number] => compile({ ...panel, joints: [
    { id: "way", kind: "hinge", at: { part: null }, carries: ["leaf"], ...joint },
  ] }).joints[0]!.axes[0]!.range!;
  const wall = (x: number) => ({ part: null, offset: { x }, turn: { z: -90 } });
  // The leaf reaches from 0 to 2 m along X.
  const [back, forth] = range({ kind: "slider", travel: { point: { part: "leaf", align: { x: "max" } }, plane: wall(5) },
    reverse: { point: { part: "leaf", align: { x: "min" } }, plane: wall(-1) } });
  assert.ok(Math.abs(back + 1) < 1e-12 && Math.abs(forth - 3) < 1e-12);
  const tip = { part: "leaf", align: { x: "max" } };
  const [down, up] = range({ kind: "hinge", at: { part: null, turn: { x: 90 } },
    travel: { point: tip, plane: { part: null, offset: { y: 1 } } },
    reverse: { point: tip, plane: { part: null, offset: { y: -Math.SQRT2 } } } });
  assert.ok(Math.abs(down + 45) < 1e-12 && Math.abs(up - 30) < 1e-12);
  // The same turn back, measured along the way its tip goes.
  assert.ok(Math.abs(range({ kind: "hinge", travel: 10, reverse: { arc: Math.PI / 2, radius: 2 } })[0] + 45) < 1e-12);
  assert.throws(() => range({ kind: "slider", travel: 1, reverse: { point: { part: null }, plane: wall(-1) } }), /must move the point/);
});

test("a joint that several others lead goes by the sum of what each gives it", (): void => {
  const degrees = 180 / Math.PI;
  const joint = (id: string, own: object): IModelInput["joints"][number] =>
    ({ id, kind: "hinge", at: { part: null }, carries: [], ...own }) as IModelInput["joints"][number];
  type Term = IAutoMovieRigCouplingSum.ITerm;
  const sum = (terms: readonly Term[]): IAutoMovieModelRig => ({ couplings: [{
    type: "sum", id: "tendon", terms: [{ coordinate: { of: "tip" }, factor: 1 }, ...terms], range: { least: 0, most: 0 } }] });
  const finger = (terms: readonly Term[], own: object = {}): IModelInput => ({ ...panel, joints: [
    joint("tip", { carries: ["leaf"], ...own }), joint("a", { travel: 90 }), joint("b", { travel: 90, reverse: 10 }),
  ], rig: sum(terms) });
  const terms: readonly Term[] = [{ coordinate: { of: "a" }, factor: -0.5 }, { coordinate: { of: "b" }, factor: -0.25 }];
  const record = compile(finger(terms));
  const reader = modelReader(record, { tables: ["state"], sites: [] });
  const bent = reader.read({ type: "state", state: { a: [0.6 * degrees], b: [0.8 * degrees] } });
  assert.ok(bent.success);
  assert.ok(Math.abs(bent.value.state.tip![0]! / degrees - 0.5) < 1e-12);
  // All that both can give together, and no state may name it in their place.
  assert.deepEqual(reader.joints[0]!.axes[0]!.range, [-2.5, 67.5]);
  const led = reader.read({ type: "state", state: { tip: [10] } });
  assert.ok(!led.success);
  assert.deepEqual(led.errors.map(({ reason }) => reason), ["Drive a and b instead of tip"]);
  // A stop within the sum is told where a state goes past it.
  const short = modelReader(compile(finger(terms, { travel: 40, reverse: 40 })), { tables: ["state"], sites: [] });
  assert.ok(short.read({ type: "state", state: { a: [60] } }).success);
  assert.ok(!short.read({ type: "state", state: { a: [90], b: [90] } }).success);
  // One term may be read from a table, which gives its leader the range.
  const rows = [{ at: 0, value: 0 }, { at: 20, value: 5 }, { at: 40, value: 30 }];
  const mixed = modelReader(compile({ ...panel, joints: [
    joint("tip", { carries: ["leaf"] }), joint("a", { travel: 90 }), joint("b", {}),
  ], rig: sum([terms[0]!, { coordinate: { of: "b" }, factor: -1, table: { rows } }]) }), { tables: ["state"], sites: [] });
  assert.deepEqual(mixed.joints[2]!.axes[0]!.range, [0, 40]);
  const both = mixed.read({ type: "state", state: { a: [10], b: [30] } });
  assert.ok(both.success);
  assert.equal(both.value.state.tip![0], 5 + 17.5);
  // A term may be multiplied by the travel of another joint, which then leads as well.
  const clutched = modelReader(compile(finger([{ coordinate: { of: "a" }, factor: -0.1, times: { of: "b" } }])), { tables: ["state"], sites: [] });
  assert.deepEqual(clutched.joints[0]!.axes[0]!.range, [-90, 810]);
  const driven = clutched.read({ type: "state", state: { a: [40], b: [5] } });
  assert.ok(driven.success);
  assert.equal(driven.value.state.tip![0], 20);
  const loose = clutched.read({ type: "state", state: { a: [40] } });
  assert.ok(loose.success);
  assert.equal(loose.value.state.tip![0], 0);
  assert.throws(() => compile(finger([{ coordinate: { of: "gone" }, factor: -1 }])), /Missing leader gone of tip/);
});

test("a rack goes by its pinion and back, and joints that follow in a ring are told by their names", (): void => {
  const gear = compile({ ...panel, joints: [
    { id: "pinion", kind: "hinge", at: { part: null }, carries: [], travel: 360 },
    { id: "rack", kind: "slider", at: { part: null }, carries: ["leaf"] },
  ], rig: { couplings: [geared("rack", "pinion", 0.02 * Math.PI / 180)] } });
  const reader = modelReader(gear, { tables: ["state"], sites: [] });
  const forth = reader.read({ type: "state", state: { pinion: [180] } });
  assert.ok(forth.success);
  assert.ok(Math.abs(forth.value.state.rack![0]! - 0.02 * Math.PI) < 1e-15);
  const back = reader.read({ type: "state", state: { rack: [0.02 * Math.PI] } });
  assert.ok(back.success);
  assert.ok(Math.abs(back.value.state.pinion![0]! - 180) < 1e-10);
  assert.throws(() => compile({ ...panel,
    joints: ["left", "right"].map((id) => ({ id, kind: "hinge", at: { part: null }, carries: [], travel: 90 }) as const),
    rig: { couplings: [geared("left", "right", 1), geared("right", "left", 1)] } }), /Cyclic transmission through left, right/);
});

test("a screw inherits its range from the arm resting on the rising head", (): void => {
  const reader = modelReader(compile({ ...panel, parts: [...panel.parts, { id: "head", shape: { type: "sphere", radius: 0.1 } }], joints: [
    { id: "dial", kind: "hinge", at: { part: null }, carries: [] },
    { id: "rise", kind: "slider", at: { part: null, turn: { z: 90 } }, carries: ["head"] },
    { id: "lift", kind: "hinge", at: { part: null, turn: { x: 90 } }, carries: ["leaf"],
      travel: { point: { part: "leaf", align: { x: "max" } }, plane: { part: null, offset: { y: 1 } } } },
  ], rig: { couplings: [geared("rise", "dial", 0.25),
    { type: "linkage", id: "rest", leader: { of: "rise" }, follower: { of: "lift" },
      point: { part: "leaf", align: { x: "max" } }, against: { part: "head" }, along: { x: 0, y: 1, z: 0 } },
  ] } }), { tables: ["state"], sites: [] });
  assert.ok(Math.abs(reader.joints[0]!.axes[0]!.range![1] - 4) < 1e-12);
  assert.ok(Math.abs(reader.joints[2]!.axes[0]!.range![1] - 30) < 1e-12);
  const state = reader.read({ type: "state", state: { lift: [15] } });
  assert.ok(state.success);
  assert.ok(Math.abs(state.value.state.dial![0]! - 8 * Math.sin(Math.PI / 12)) < 1e-12);
});

test("inverse transmission stops stay inside the follower range for either ratio sign", () => {
  const transmission = (ratio: number, travel: number, driver?: number) =>
    compile({ ...panel, joints: [
      { id: "dial", kind: "hinge", at: { part: null }, carries: [],
        ...(driver !== undefined && { travel: driver }) },
      { id: "rise", kind: "slider", at: { part: null }, carries: ["leaf"],
        travel, reverse: travel },
    ], rig: { couplings: [geared("rise", "dial", ratio)] } });
  // These are adjacent binary64 numbers bracketing the exact quotient.
  const inside = 2.333333333333333;
  const outside = 2.3333333333333335;
  assert.equal(0.7 / 0.3, outside);
  assert.ok(outside * 0.3 > 0.7 && inside * 0.3 < 0.7);
  for (const ratio of [0.3, -0.3]) {
    const reader = modelReader(transmission(ratio, 0.7), { tables: ["state"], sites: [] });
    assert.deepEqual(reader.joints[0]!.axes[0]!.range, [-inside, inside]);
    assert.deepEqual(reader.joints[1]!.axes[0]!.range, [-0.7, 0.7]);
    for (const stop of [-inside, inside]) {
      const result = reader.read({ type: "state", state: { dial: [stop] } });
      assert.ok(result.success);
      assert.equal(result.value.state.rise![0], stop * ratio);
    }
    assert.throws(() => transmission(ratio, 0.7, outside), /outside declared range of rise/);
  }
  const exact = modelReader(transmission(0.25, 1), { tables: ["state"], sites: [] });
  assert.deepEqual(exact.joints[0]!.axes[0]!.range, [-4, 4]);
  assert.throws(() => transmission(Number.MIN_VALUE, 1), /Unrepresentable inverse/);
  assert.throws(() => transmission(4, Number.MIN_VALUE), /Unrepresentable inverse/);
});

test("the moving string stays within one radius at each knot and between knots", (): void => {
  const record = compile({ ...panel, physics: null, connections: [], sites: [], parts: [
    { id: "limb", shape: { type: "strut", from: { part: null }, to: { part: null, offset: { y: 1, z: 0.2 } }, radius: 0.01 } },
    { id: "nock", shape: { type: "sphere", radius: 0.01 } },
  ], lines: [{ id: "string", from: { part: "limb", align: { y: "max" } },
    to: { part: "nock", offset: { z: 0.2 } }, radius: 0.001 }],
  joints: [
    { id: "bend", kind: "hinge", at: { part: null, turn: { z: -90 } }, carries: ["limb"] },
    { id: "draw", kind: "slider", at: { part: null, turn: { y: -90 } }, carries: ["nock"], travel: 0.5 },
  ], rig: { couplings: [{ type: "line", id: "tension", leader: { of: "draw" }, follower: { of: "bend" }, line: "string" }] } });
  const [term] = record.laws![0]!.terms;
  assert.ok(term?.type === "table" && term.table.length > 2);
  const reader = modelReader(record, { tables: ["span"], sites: [] });
  const published = modelReader({ ...record, drives: undefined }, { tables: ["span"], sites: [] });
  let previous: number = 0;
  for (const { leader } of term.table) {
    for (const x of [(previous + leader) / 2, leader]) {
      const request = { type: "span", line: "string", state: { draw: [x] } } as const;
      const value = reader.read(request);
      const table = published.read(request);
      assert.ok(table.success && Math.abs(table.value.span.length - 1) <= 0.001);
      assert.ok(value.success && Math.abs(value.value.span.length - 1) <= 1e-12);
    }
    previous = leader;
  }
});

test("nested images cannot silently replace a project texture", (): void => {
  const material = { ...compile(panel).model.materials[0]!, baseColorTexture: "oak" };
  const member = compile({ ...panel, materials: [material], parts: [
    { ...panel.parts[0]!, material: material.id },
  ] });
  const parent: IModelInput = {
    ...panel, joints: [], sites: [], connections: [], assemblies: { 0: member },
    parts: [{ id: "unit", shape: { type: "assembly", model: { type: "reference", target: "model",
      id: "panel" } } }],
    physics: null,
  };
  assert.equal(compile(parent).model.materials[0]!.baseColorTexture, "oak");
  assert.throws(() => compile({ ...parent, images: [{ id: "oak", mimeType: "image/png",
    data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  }] }), /shadows project texture/);
  assert.throws(() => compile({ ...panel, parts: [...panel.parts, {
    id: "copy", shape: panel.parts[0]!.shape, material: "leaf",
  }] }), /Missing material/);
});

test("nested MatCap images follow their owner beside a project image", (): void => {
  const material = { ...compile(panel).model.materials[0]!, illustration: { matcap: "foil" } };
  const image = { id: "foil", mimeType: "image/png" as const,
    data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=" };
  const child: IModelInput = {
    ...panel, materials: [material], images: [image],
    parts: [{ ...panel.parts[0]!, material: material.id }],
  };
  const member: IModelRecord = compile(child);
  const parent: IModelInput = {
    ...panel, joints: [], sites: [], connections: [], physics: null,
    assemblies: { 0: member, 1: member },
    parts: ["left", "right"].map((id) => ({
      id, shape: { type: "assembly", model: { type: "reference", target: "model", id: "panel" } },
    })),
    materials: [material],
  };
  const { model }: IModelRecord = compile(parent);
  const names: string[] = model.images.map(({ id }) => id);
  assert.equal(new Set(names).size, 2);
  assert.ok(!names.includes("foil"));
  assert.deepEqual(model.materials.map((entry) => entry.illustration?.matcap), ["foil", ...names]);
  assert.equal(member.model.materials[0]!.illustration?.matcap, "foil");
  assert.throws(() => compile({
    ...parent, images: [image], assemblies: { 0: compile({ ...child, images: [] }), 1: member },
  }), /shadows project texture/);
});

test("a part's image keeps its own colours unless the part states one", (): void => {
  const image = { id: "leaves", mimeType: "image/png" as const,
    data: "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=" };
  const card = (color?: string): IModelInput => ({ ...panel, images: [image], parts: [
    { ...panel.parts[0]!, ...(color === undefined ? {} : { color }), texture: { image: "leaves" } },
  ] });
  const drawn = (color?: string) => compile(card(color)).model.materials[0]!;
  assert.equal(drawn().baseColorTexture, "leaves");
  assert.deepEqual([drawn().baseColor.r, drawn().baseColor.g, drawn().baseColor.b], [1, 1, 1]);
  assert.deepEqual([drawn("#ff0000").baseColor.r, drawn("#ff0000").baseColor.g], [1, 0]);
});

test("a rotated wearer moves local parts and both forms of site exactly once", (): void => {
  const root = { ...identity(), translation: { x: 3, y: 4, z: 5 }, rotation: { x: 0, y: 0, z: 1, w: 0 } };
  const frame = { ...identity(), translation: { x: 0, y: 1, z: 0 } };
  const plan = { id: "wrist", target: "joint", frame } as const;
  const bones = [{ bone: "wrist", parent: "arm", rest: frame }, { bone: "arm", parent: null, rest: root }];
  const mount = mountFrame(plan, bones, []);
  const model = compile({ ...panel, mount, sites: [
    ...panel.sites, { id: "wear", at: { part: null } },
  ] });
  assert.deepEqual(model.model.affordances.find((a) => a.id === "wear")!.frame.translation, { x: 3, y: 2, z: 5 });
  assert.deepEqual(model.model.affordances.find((a) => a.id === "pull")!.frame.translation, { x: 1, y: 2, z: 5 });
  assert.deepEqual(model.model.parts[0]!.transform!.translation, { x: 2, y: 2, z: 5 });
  assert.equal(model.model.parts[0]!.attachedBone, null);
  assert.throws(() => mountFrame(plan, [], []), /wrist/);
  assert.throws(() => mountFrame({ ...plan, frame: { ...frame, scale: { x: 2, y: 1, z: 1 } } }, bones, []), /scale/);
});

test("a trunk has distinct forward entry, final exit, nearest point and undomed stations", (): void => {
  const body: IModelInput = {
    ...panel, joints: [], connections: [], parts: [{ id: "trunk", shape: {
      type: "oval", across: 1, along: 2, sides: 12, latitudes: 3, start: 1, end: 1,
      from: { part: null, offset: { z: -3 } }, to: { part: null, offset: { z: 3 } },
    } }],
    sites: [
      { id: "entry", at: { part: "trunk", cast: {
        from: { part: null, offset: { y: 4 } }, toward: { x: 0, y: -1, z: 0 },
      } } },
      { id: "exit", at: { part: "trunk", cast: {
        from: { part: "trunk", station: { at: 0.25 } }, toward: { x: 0, y: -1, z: 0 }, stop: "exit",
      } } },
      { id: "nearest", at: { part: "trunk", nearest: { part: null, offset: { x: 4 } } } },
      { id: "billet", at: { part: "trunk", station: { at: 0.5, angle: -60 } } },
    ],
  };
  const [entry, exit, nearest, billet] = compile(body).model.affordances.map((site) => site.frame.translation);
  assert.ok(Math.abs(entry!.y - 2) < 1e-12);
  assert.ok(Math.abs(exit!.y + 2) < 1e-12 && Math.abs(exit!.z + 1.5) < 1e-12);
  assert.ok(Math.abs(nearest!.x - 1) < 1e-12);
  assert.ok(Math.abs(billet!.x - 0.5) < 1e-12 && Math.abs(billet!.y - Math.sqrt(3)) < 1e-12);
});

test("an opening supplies the grip centre, section perimeter and available limb length", (): void => {
  const ring = (x: number, y: number) => [{ x, y }, { x: -x, y }, { x: -x, y: -y }, { x, y: -y }];
  const record = compile({ ...panel, joints: [], connections: [],
    parts: [{ id: "rim", shape: { type: "extrusion", outer: ring(3, 4), holes: [ring(2, 2)], depth: 0.5 } }],
    sites: [{ id: "grip",
      at: { part: "rim", limb: { hole: 0, side: "x-min", face: "z-min" } } }],
  });
  const grip = record.model.affordances[0]!;
  assert.deepEqual(grip.frame.translation, { x: -2.5, y: 0, z: -0.25 });
  assert.equal(grip.length, 4);
  assert.equal(grip.aperture, 3 / Math.PI);
});

test("clockwise path stations use the measured girth independently of chord count", (): void => {
  const record = compile({ ...panel, joints: [], connections: [], physics: null,
    parts: [{ id: "chain", shape: { type: "path", radius: 0.01, closed: true, points: [{
      center: { x: 0, y: 1 }, radii: { x: 2, perimeter: 4 * Math.PI }, from: 0, to: -360, segments: 5,
    }] } }],
    sites: [{ id: "pendant", at: { part: "chain", station: { arc: 0, angle: 270 } } }],
  });
  assert.deepEqual(record.contacts[0]!.point, { x: 0, y: -1, z: 0 });
  assert.ok(Math.abs(record.contacts[0]!.normal.y + 1) < 1e-12);
});

test("a seated stone shares its support, mass and ray exit at every diameter", (): void => {
  const rock = (diameter: number, seed: string) => compile({ ...panel, joints: [],
    parts: [{ id: "stone", shape: { type: "stone", seed, diameter } }],
    connections: [{ parent: { part: null }, child: { part: "stone", align: { y: "min" } } }],
    physics: { density: 2700, material: "stone", rests: "stone", ground: "concrete" },
    sites: [{ id: "top", at: { part: "stone", farthest: { x: 0, y: 1, z: 0 } } },
      { id: "side", at: { part: "stone", cast: { from: { part: "stone", align: { y: "center" } },
        toward: { x: 0, y: 0, z: 1 }, stop: "exit" } } }],
  });
  const seed = "00000000000003ff";
  const small = rock(0.5, seed);
  const large = rock(1, seed);
  const vertices = large.model.cells.get("stone")!.points;
  assert.ok(vertices.filter((p) => p.y === 0).length >= 3);
  for (const p of vertices) for (const q of vertices)
    assert.ok(Math.hypot(p.x - q.x, p.z - q.z) <= 1 + 4 * Number.EPSILON);
  assert.ok(Math.abs(Math.max(...vertices.map((p) => p.x)) - 0.5) < 1e-14);
  assert.ok(Math.abs(Math.min(...vertices.map((p) => p.x)) + 0.5) < 1e-14);
  assert.equal(large.contacts[0]!.point.y, Math.max(...vertices.map((p) => p.y)));
  // The ray leaves the middle of the stone through the nearest plane that holds three
  // corners and has every other corner behind it.
  const middle = { x: 0, y: large.contacts[0]!.point.y / 2, z: 0 };
  let exit: number = Infinity;
  for (const a of vertices) for (const b of vertices) for (const c of vertices) {
    const normal = cross(subtract(b, a), subtract(c, a));
    const size: number = length(normal);
    if (!(normal.z > 0) || vertices.some((p) => dot(subtract(p, a), normal) > ulps(1, 8) * size)) continue;
    exit = Math.min(exit, dot(subtract(a, middle), normal) / normal.z);
  }
  assert.ok(vclose(large.contacts[1]!.point, { ...middle, z: exit }, ulps(1, 64)), `${large.contacts[1]!.point.z} ${exit}`);
  assert.ok(Math.abs(large.model.properties!.mass / small.model.properties!.mass - 8) < 1e-12);
  for (const record of [small, large]) {
    assert.equal(record.model.friction, null);
    assert.equal(record.model.kineticFriction, null);
    assert.equal(record.scene.body!.friction, undefined);
    assert.equal(record.scene.body!.kineticFriction, undefined);
    for (const part of ["stone", null]) {
      const query = modelAttempt("model.product", () => modelProduct(record,
        { type: "friction", part, against: "concrete" }));
      assert.ok(!query.success);
      assert.equal(query.errors[0]!.kind, "unsupported");
      assert.equal(query.errors[0]!.value, "concrete");
    }
    assert.equal(modelProduct(record, { type: "surface", part: "stone" }), "stone");
    assert.ok(record.scene.body!.mass > 0);
  }
  assert.equal(modelKey(large), modelKey(rock(1, seed.toUpperCase())));
  assert.notEqual(modelKey(large), modelKey(rock(1, "0000000000000000")));
  assert.throws(() => rock(1, "3ff"));
});

test("a hollow ball, box or bucket turns as a shell of the same mass", (): void => {
  const at = (shape: IModelInput["parts"][number]["shape"], physics: IModelInput["physics"]): IModelInput =>
    ({ ...panel, joints: [], sites: [], connections: [], physics, parts: [{ id: "ball", shape, hollow: true }] });
  const physics: IModelInput["physics"] = { mass: 0.6, material: "composite" };
  const { mass, inertia } = compile(at({ type: "sphere", radius: 0.12 }, physics)).model.properties!;
  assert.equal(mass, 0.6);
  // 2/3 of 0.6 kg times 0.12 m squared.
  for (const moment of [inertia.xx, inertia.yy, inertia.zz]) assert.ok(Math.abs(moment - 0.00576) < 1e-15);
  // 5/18 of 0.6 kg times the square of an edge.
  const box = compile(at({ type: "box", width: 1, depth: 1, height: 1 }, physics)).model.properties!;
  for (const moment of [box.inertia.xx, box.inertia.yy, box.inertia.zz]) assert.ok(Math.abs(moment - 1 / 6) < 1e-12);
  // A drawn bucket has no lid, so a floor of one part and a side of four put its middle at two fifths of its height.
  const bucket = compile(at({ type: "revolution", segments: 4,
    profile: [{ x: 0, y: 0 }, { x: Math.SQRT1_2, y: 0 }, { x: Math.SQRT1_2, y: 1 }] }, physics)).model.properties!;
  assert.equal(bucket.mass, 0.6);
  assert.ok(Math.abs(bucket.centerOfMass.y - 0.4) < 1e-12);
  assert.throws(() => compile(at({ type: "sphere", radius: 0.12 }, { density: 80, material: "composite" })),
    /needs its own mass or share/);
});

test("a hollow part weighs and turns as its wall, whatever convex solid it is", (): void => {
  const at = (shape: IModelInput["parts"][number]["shape"], hollow: number, mass?: number): IModelInput =>
    ({ ...panel, joints: [], sites: [], connections: [], parts: [{ id: "ball", shape, hollow }],
      physics: { material: "composite", ...(mass === undefined ? { density: 1000 } : { mass }) } });
  const close = (actual: number, expected: number): void => assert.ok(Math.abs(actual - expected) < 1e-9 * Math.max(1, expected), `${actual} is not ${expected}`);
  // A box less the box a wall smaller on each side.
  const outer: number = 1 * 0.6 * 0.4;
  const inner: number = 0.9 * 0.5 * 0.3;
  const about = (a: number, b: number): number =>
    1000 * (outer * (a * a + b * b) - inner * ((a - 0.1) ** 2 + (b - 0.1) ** 2)) / 12;
  for (const shape of [
    { type: "box", width: 1, height: 0.6, depth: 0.4 },
    { type: "extrusion", outer: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 0.6 }, { x: 0, y: 0.6 }], depth: 0.4 },
  ] satisfies IModelInput["parts"][number]["shape"][]) {
    const { mass, inertia } = compile(at(shape, 0.05)).model.properties!;
    close(mass, 1000 * (outer - inner));
    close(inertia.xx, about(0.6, 0.4));
    close(inertia.yy, about(1, 0.4));
    close(inertia.zz, about(1, 0.6));
  }
  // A ball whose wall is nearly half its radius: 2/5 of the mass times (r^5 - s^5) / (r^3 - s^3).
  const ball = compile(at({ type: "sphere", radius: 0.02 }, 0.0095, 0.024)).model.properties!;
  const moment: number = 0.4 * 0.024 * (0.02 ** 5 - 0.0105 ** 5) / (0.02 ** 3 - 0.0105 ** 3);
  for (const value of [ball.inertia.xx, ball.inertia.yy, ball.inertia.zz]) assert.ok(Math.abs(value - moment) < 1e-15);
  assert.throws(() => compile(at({ type: "sphere", radius: 0.02 }, 0.02)), /fills the hollow part ball/);
  assert.throws(() => compile(at({ type: "sphere", radius: 0.02 }, 0)), /needs a positive wall/);
  const bent = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 0.2 }, { x: 0.2, y: 0.2 }, { x: 0.2, y: 1 }, { x: 0, y: 1 }];
  assert.throws(() => compile(at({ type: "extrusion", outer: bent, depth: 0.4 }, 0.01)), /no single convex solid/);
});

test("a stated material weighs, sounds, rubs and looks as its record says", (): void => {
  const cork: IAutoMovieModelSubstance = {
    id: "cork", density: { value: 200, source: "test" }, acoustic: "wood",
    friction: [{ against: "glass", static: 0.6, kinetic: 0.5, source: "test" }],
    appearance: { color: "#ff0000", metallic: 0.25, roughness: 0.9, source: "test" },
  };
  const block: IModelInput = { ...panel, joints: [], sites: [], connections: [],
    parts: [{ id: "block", shape: { type: "box", width: 1, depth: 1, height: 0.5 } }],
    physics: { material: cork, rests: "glass" } };
  const record = compile(block);
  assert.ok(Math.abs(record.model.properties!.mass - 100) < 1e-12);
  assert.equal(record.model.acoustic, "wood");
  // A solid and its surface name the material, and the model keeps the record.
  assert.deepEqual([record.model.material, record.model.surfaces.block, record.model.substances], ["cork", "cork", { cork }]);
  assert.deepEqual(modelProduct(record, { type: "surface", part: "block" }), cork);
  assert.deepEqual(record.model.materials.map(({ metallic, roughness, baseColor }) => [metallic, roughness, baseColor.r]),
    [[0.25, 0.9, 1]]);
  const pair = { static: 0.6, kinetic: 0.5, source: "test" };
  // Either side of the pair may state it.
  assert.deepEqual(modelProduct(record, { type: "friction", part: "block", against: "glass" }), pair);
  assert.deepEqual(modelProduct(record, { type: "friction", part: null, against: cork }), pair);
  // A shape carries the name of a material that another model states.
  const glass = compile({ ...block, physics: { material: "glass", mass: 1,
    rests: { id: "ice cream", friction: [{ against: "cork", static: 0.2, kinetic: 0.1, source: "test" }] } } });
  assert.deepEqual(modelProduct(glass, { type: "friction", part: null, against: "cork" }), { static: 0.2, kinetic: 0.1, source: "test" });
  const unmeasured = modelAttempt("model.product", (issues) => modelProduct(glass, { type: "friction", part: null, against: "steel" }, issues));
  assert.ok(unmeasured.success);
  assert.match(unmeasured.warnings![0]!.reason, /No measured friction for ice cream against steel/);
  const unknown = modelAttempt("model.product", (issues) => modelProduct(glass, { type: "friction", part: null, against: "felt" }, issues));
  assert.ok(!unknown.success);
  assert.deepEqual(unknown.errors.map(({ kind, value }) => [kind, value]), [["unsupported", "felt"]]);
  // A mass the model states comes before the density.
  assert.equal(compile({ ...block, physics: { material: cork, mass: 3 } }).model.properties!.mass, 3);
  // One identifier means one material.
  const other = modelAttempt("model.product", () => compile({ ...block, physics: { material: cork, rests: { ...cork, acoustic: "stone" } } }));
  assert.ok(!other.success);
  assert.match(other.errors[0]!.reason, /Two materials are named "cork"/);
  for (const [material, path, reason] of [
    ["corck", ["physics", "material"], /Unknown material "corck"/],
    [{ id: "steel" }, ["physics", "material"], /"steel" is a common material/],
    [{ ...cork, density: { value: 0, source: "test" } }, ["physics", "material", "density", "value"], /positive density/],
    [{ ...cork, scraping: { power: 0.5, source: "test" } }, ["physics", "material", "scraping", "power"], /at most 0/],
  ] as const) {
    const refused = modelAttempt("model.product", () => compile({ ...block, physics: { material } }));
    assert.ok(!refused.success);
    assert.deepEqual(refused.errors.map((error) => error.segments), [path]);
    assert.match(refused.errors[0]!.reason, reason);
  }
});

test("a ball distinguishes the actual support from the bulk and declared ground", (): void => {
  const ball: IModelInput = { ...panel, joints: [], sites: [],
    parts: [{ id: "ball", shape: { type: "sphere", radius: 0.12 } }],
    connections: [{ parent: { part: null }, child: { part: "ball", align: { y: "min" } } }],
    physics: { mass: 0.62, material: "composite", rests: "rubber" },
  };
  const model = compile(ball);
  assert.deepEqual(model.scene.body!.centerOfMass, model.solids.ball![0]!.transform.position);
  assert.equal(modelProduct(model, { type: "surface", part: "ball" }), "composite");
  assert.equal(model.scene.body!.kineticFriction, undefined);
  const pair = { type: "friction", part: null, against: "concrete" } as const;
  assert.deepEqual(modelProduct(model, pair), { static: 1, kinetic: 0.7,
    source: "https://openstax.org/books/university-physics-volume-1/pages/6-2-friction" });
  const unknown = compile({ ...ball, physics: { material: "composite", mass: 0.62 } });
  assert.notEqual(modelKey(unknown), modelKey(model));
  assert.throws(() => modelProduct(unknown, pair));
  const bound = compile({ ...ball, physics: { ...ball.physics!, ground: "concrete" } });
  assert.equal(bound.scene.body!.kineticFriction, 0.7);
  assert.throws(() => modelProduct(bound, { ...pair, against: "felt" }));
});

test("a model of another id and name has the same key, and one of another size has not", (): void => {
  const record = compile(panel);
  const named = compile({ ...panel, id: "gate", name: "gate" });
  assert.equal(modelKey(named), modelKey(record));
  assert.equal(named.model.name, "gate");
  assert.notEqual(modelKey(compile({ ...panel, parts: [{ id: "leaf", shape: { type: "box", width: 2, depth: 1, height: 4 } }] })), modelKey(record));
  const suppliedA = suppliedModel(record.scene);
  const suppliedB = suppliedModel({ ...record.scene, id: "other", name: "renamed" });
  assert.equal(modelKey(suppliedB), modelKey(suppliedA));
  assert.equal(suppliedB.model.name, "renamed");
});

test("a mass that the stated bound raises is told with both masses", (): void => {
  const pins = (minimum: number): ReturnType<typeof modelResult<IModelRecord>> => modelResult("model.assembly", (issues) =>
    assembleModel({ ...panel, joints: [], sites: [], connections: [], physics: { mass: 1.001, material: "steel" },
      correction: { type: "bound-mass", minimum, source: "test" },
      parts: [
        { id: "block", mass: 1, shape: { type: "box", width: 1, height: 1, depth: 1 } },
        { id: "pin", mass: 0.001, shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
      ],
    }, (shape, physical, index) => issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]), issues));
  const raised = pins(0.01);
  assert.equal(raised.value!.model.masses.pin, 0.01);
  const told = raised.warnings!.filter(({ producer }) => producer === "model.mass");
  assert.deepEqual(told.map(({ value, segments, severity }) => ({ value, segments, severity })),
    [{ value: 0.001, segments: ["parts", 1, "mass"], severity: "warning" }]);
  assert.match(told[0]!.reason, /^pin has a mass of 0\.001 kg and gets 0\.01 kg/);
  assert.equal((pins(0.0005).warnings ?? []).some(({ producer }) => producer === "model.mass"), false);
});

test("a mass that is stated on a part without a volume is told where it is stated", (): void => {
  const told = (over: Partial<IModelInput["parts"][number]>) => {
    const { value, warnings = [] } = modelResult<IModelRecord>("model.assembly", (issues) =>
      assembleModel({ ...panel, joints: [], sites: [], connections: [], physics: { density: 2, material: "wood" },
        parts: [
          { id: "block", shape: { type: "box", width: 1, height: 1, depth: 1 } },
          { id: "sheet", shape: { type: "sheet", outline: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 0, y: 1 }] }, ...over },
        ],
      }, (shape, physical, index) => issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]), issues));
    assert.equal(value!.model.properties!.mass, 2, "the block alone is weighed");
    return warnings.filter(({ producer }) => producer === "model.mass").map(({ value: stated, segments }) => ({ stated, segments }));
  };
  assert.deepEqual(told({ mass: 3 }), [{ stated: 3, segments: ["parts", 1, "mass"] }]);
  assert.deepEqual(told({ density: 5 }), [{ stated: 5, segments: ["parts", 1, "density"] }]);
  assert.deepEqual(told({ massPer: { squareMetre: 0.2, across: "z" } }), [{ stated: null, segments: ["parts", 1, "massPer"] }]);
  assert.deepEqual(told({}), []);
  assert.deepEqual(told({ mass: 3, drawn: true }), []);
});

test("parts that are placed on each other in a ring are told with the closed path", (): void => {
  const on = (child: string, parent: string): NonNullable<IModelInput["connections"]>[number] =>
    ({ parent: { part: parent, align: { y: "max" } }, child: { part: child, align: { y: "min" } } });
  const ring = modelResult("model.assembly", (issues) => assembleModel({
    ...panel, joints: [], sites: [], physics: null, connections: [on("a", "b"), on("b", "c"), on("c", "a")],
    parts: ["a", "b", "c"].map((id) => ({ id, drawn: true, shape: { type: "box", width: 1, height: 1, depth: 1 } })),
  }, (shape, physical, index) => issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]), issues));
  assert.ok(!ring.success);
  assert.deepEqual(ring.errors.filter(({ kind }) => kind === "cycle").map(({ reason }) => reason),
    ["Cyclic placement through a, b, c, a."]);
});

test("named and numbered attachments choose the same segment for sites and lines", (): void => {
  const record = compile({ ...panel, physics: null, joints: [], connections: [],
    parts: [{ id: "path", features: { last: 1 }, shape: { type: "path", radius: 0.01,
      points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 2, z: 0 }] } }],
    sites: [{ id: "grip", at: { part: { path: ["path"], feature: "last" } } }],
    lines: [{ id: "cord", from: { part: { path: ["path"], feature: 1 } }, to: { part: null }, radius: 0.01 }],
  });
  const end = record.model.spans[0]!.from;
  assert.ok(end.type === "part");
  assert.equal(end.part, record.model.parts[1]!.id);
  assert.equal(record.contacts[0]!.part, end.part);
  assert.deepEqual(end.at, { x: 0, y: 0, z: 0 });
});

test("a shared nock can leave its orientation free or give it to just one string", (): void => {
  const bow: IModelInput = { ...panel, joints: [], lines: [
    { id: "top", from: { part: null, offset: { y: 1 } }, to: { part: null, contact: "pull" }, radius: 0.01 },
    { id: "bottom", from: { part: null, offset: { y: -1 } }, to: { part: null, contact: "pull" }, radius: 0.01 },
  ] };
  const free = compile(bow);
  assert.deepEqual(free.model.affordances[0]!.frame.rotation, identity().rotation);
  assert.deepEqual(modelProduct(free, { type: "fixedParts" }), ["leaf"]);
  assert.ok(free.model.masses.top! > 0);
  assert.equal(free.solids.top, undefined);
  const imposed = bow.lines.map((line) => ({ ...line, to: { ...line.to, overhang: 0 } }));
  assert.notDeepEqual(compile({ ...bow, lines: [imposed[0]!, bow.lines[1]!] }).model.affordances[0]!.frame.rotation,
    identity().rotation);
  const conflict = modelAttempt("model.assembly", () => compile({ ...bow, lines: imposed }));
  assert.ok(!conflict.success);
  assert.deepEqual(conflict.errors[0]!.segments, ["lines", 1]);
  assert.match(conflict.errors[0]!.reason, /pull/);
  assert.throws(() => compile({ ...bow, lines: [{ ...imposed[0]!, from: { part: null, overhang: 0 } }] }));
});

test("assembleModel preserves lights, outputs, and finding parity", (): void => {
  const lit: IModelInput = {
    ...panel,
    lights: [{
      id: "bulb",
      type: "point",
      color: { r: 1, g: 1, b: 1, a: null, hex: null },
      intensity: 5,
      range: 0,
      at: { part: "leaf", align: { x: "max" } },
    }],
    outputs: [{ channel: "glow", factor: 2, to: { type: "light", light: "bulb", property: "emission" } }],
    rig: { channels: [{ id: "glow", unit: "1", range: null, rest: 0 }] },
  };
  const result = modelResult("model.assembly", (issues) =>
    assembleModel(
      lit,
      (shape, physical, index) => issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
      issues,
    ),
  );
  assert.ok(result.success);
  assert.equal(result.value.scene.lights?.length, 1);
  assert.equal(result.value.scene.outputs?.length, 1);
});

function partPort(
  x: number,
  y: number,
  z: number,
  accepts: IAutoMoviePartPort["accepts"] = "both",
  xyzw: readonly [number, number, number, number] = [0, 0, 0, 1],
  fit?: IAutoMoviePartPort.IFit,
): IAutoMoviePartPort {
  return {
    frame: { xyz: [x, y, z], xyzw },
    accepts,
    ...(fit !== undefined ? { fit } : {}),
  };
}

function densityBlock(
  width: number,
  height: number,
  depth: number,
  ports: Readonly<Record<string, IAutoMoviePartPort>>,
  kgPerM3: number = 500,
): IAutoMoviePartLeaf {
  return {
    type: "leaf",
    element: {
      shape: { type: "box", width, height, depth },
      weight: { type: "density", kgPerM3 },
    },
    ports,
  };
}

test("preserves empty pivots and transforms each mass once", (): void => {
  // 1. Parallel-axis mass & inertia aggregation: 6 kg center + two 2 kg spheres at +-1 m.
  const tinyRadius: number = 1e-3;
  const centerSphere: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "sphere", radius: tinyRadius },
      weight: { type: "measured", kg: 6 },
    },
    ports: {
      west: partPort(-1, 0, 0),
      east: partPort(1, 0, 0),
    },
  };
  const sideSphere: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "sphere", radius: tinyRadius },
      weight: { type: "measured", kg: 2 },
    },
    ports: { mount: partPort(0, 0, 0) },
  };
  const threeMasses: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "center",
    uses: {
      center: { part: centerSphere },
      left: { part: sideSphere },
      right: { part: sideSphere },
    },
    joins: {
      w: { type: "fixed", from: { use: "center", name: "west" }, to: { use: "left", name: "mount" } },
      e: { type: "fixed", from: { use: "center", name: "east" }, to: { use: "right", name: "mount" } },
    },
  };
  const fullMass = AutoMovieGeometryModel.assemblePart({
    id: "dumbbell",
    root: { part: threeMasses },
  });
  assert.ok(fullMass.success);
  const fullProps = fullMass.value.model.properties!;
  const selfIThree: number = 0.4 * 10 * tinyRadius * tinyRadius;
  assert.ok(nclose(fullProps.mass, 10, 1e-12));
  assert.ok(vclose(fullProps.centerOfMass, { x: 0, y: 0, z: 0 }, 1e-12));
  assert.ok(nclose(fullProps.inertia.xx - selfIThree, 0, 1e-12));
  assert.ok(nclose(fullProps.inertia.yy - selfIThree, 4, 1e-12));
  assert.ok(nclose(fullProps.inertia.zz - selfIThree, 4, 1e-12));

  // Remove the west 2 kg sphere -> 8 kg total, COM at +0.25 m, perpendicular offset inertia 1.5 kg*m^2.
  const twoMasses = AutoMovieGeometryModel.assemblePart({
    id: "dumbbell-one",
    root: {
      part: {
        type: "assembly",
        base: "center",
        uses: { center: { part: centerSphere }, right: { part: sideSphere } },
        joins: {
          e: { type: "fixed", from: { use: "center", name: "east" }, to: { use: "right", name: "mount" } },
        },
      },
    },
  });
  assert.ok(twoMasses.success);
  const twoProps = twoMasses.value.model.properties!;
  const selfITwo: number = 0.4 * 8 * tinyRadius * tinyRadius;
  assert.ok(nclose(twoProps.mass, 8, 1e-12));
  assert.ok(vclose(twoProps.centerOfMass, { x: 0.25, y: 0, z: 0 }, 1e-12));
  assert.ok(nclose(twoProps.inertia.yy - selfITwo, 1.5, 1e-12));
  assert.ok(nclose(twoProps.inertia.zz - selfITwo, 1.5, 1e-12));

  // 2. Empty moving pivot (zero geometry) carrying a lifting lever (mixer topology).
  const qPlusZ90: readonly [number, number, number, number] = [0, 0, Math.SQRT1_2, Math.SQRT1_2];
  const mixerBase: IAutoMoviePartLeaf = densityBlock(0.1, 0.1, 0.1, {
    pivot: partPort(0, 0.05, 0),
  });
  const emptyTurnFrame: IAutoMoviePart = {
    type: "frame",
    ports: {
      in: partPort(0, 0, 0),
      liftPivot: partPort(0, 0.02, 0, "both", qPlusZ90),
    },
  };
  const lever: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.02, height: 0.02, depth: 0.2 },
      weight: { type: "measured", kg: 0.5 },
    },
    ports: {
      mount: partPort(0, 0, -0.1, "both", qPlusZ90),
      tip: partPort(0, 0, 0.1),
    },
  };
  const mixer: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "body",
    // Intentionally author joins & uses out of topological order.
    uses: {
      lever: { part: lever },
      pivot: { part: emptyTurnFrame },
      body: { part: mixerBase },
    },
    joins: {
      lift: { type: "hinge", from: { use: "pivot", name: "liftPivot" }, to: { use: "lever", name: "mount" }, range: [0, 90] },
      turn: { type: "hinge", from: { use: "body", name: "pivot" }, to: { use: "pivot", name: "in" }, range: [-90, 90] },
    },
    ports: { tip: { use: "lever", name: "tip" } },
    controls: { turn: { joint: "turn" }, lift: { joint: "lift" } },
  };
  const mixerCompiled = AutoMovieGeometryModel.assemblePart({
    id: "mixer",
    root: { part: mixer },
  });
  assert.ok(mixerCompiled.success);
  assert.equal(mixerCompiled.value.joints.length, 2);
  const mixerReader = AutoMovieGeometryModel.preparePart(mixerCompiled.value, {
    ports: ["tip"],
    controls: ["turn", "lift"],
  });
  assert.ok(mixerReader.success);
  const mixerRest = mixerReader.value.pose({});
  assert.ok(mixerRest.success);
  assert.ok(nclose(mixerRest.value.ports.tip!.xyz[0], 0, 1e-12));
  assert.ok(nclose(mixerRest.value.ports.tip!.xyz[1], 0.07, 1e-12));
  assert.ok(nclose(mixerRest.value.ports.tip!.xyz[2], 0.2, 1e-12));
  const mixerTurned = mixerReader.value.pose({ turn: 90, lift: 0 });
  assert.ok(mixerTurned.success);
  assert.ok(nclose(mixerTurned.value.ports.tip!.xyz[0], 0.2, 1e-12));
  assert.ok(nclose(mixerTurned.value.ports.tip!.xyz[1], 0.07, 1e-12));
  assert.ok(nclose(mixerTurned.value.ports.tip!.xyz[2], 0, 1e-12));
  const mixerLifted = mixerReader.value.pose({ turn: 90, lift: 90 });
  assert.ok(mixerLifted.success);
  assert.ok(nclose(mixerLifted.value.ports.tip!.xyz[0], 0, 1e-12));
  assert.ok(nclose(mixerLifted.value.ports.tip!.xyz[1], 0.27, 1e-12));
  assert.ok(nclose(mixerLifted.value.ports.tip!.xyz[2], 0, 1e-12));
  const turnLoad = mixerReader.value.driveInertia("turn");
  assert.ok(turnLoad.success);
  assert.ok(nclose(turnLoad.value.mass, 0.5, 1e-12));

  // 3. Sibling wheel mounted on rotating hub flange, paired axles rotating only the left wheel 90 deg,
  //    plus coaxial second-bearing guide validation and rolling band transform.
  const hubBase = densityBlock(0.4, 0.02, 0.4, {
    bearing: partPort(0, 0.01, 0),
    guide: partPort(0, -0.01, 0),
    foot: partPort(0, -0.01, 0),
  });
  const flange = densityBlock(0.1, 0.02, 0.1, {
    pivot: partPort(0, -0.01, 0),
    tail: partPort(0, -0.03, 0),
    face: partPort(0, 0.01, 0),
  });
  const hub: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "base",
    uses: { base: { part: hubBase }, flange: { part: flange } },
    joins: {
      spin: { type: "hinge", from: { use: "base", name: "bearing" }, to: { use: "flange", name: "pivot" }, range: "endless" },
    },
    guides: [{ a: { use: "base", name: "guide" }, b: { use: "flange", name: "tail" }, gap: 0.001 }],
    ports: { mount: { use: "flange", name: "face" }, base: { use: "base", name: "foot" } },
    controls: { spin: { joint: "spin" } },
  };
  const wheel: IAutoMoviePartLeaf = {
    type: "leaf",
    element: {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: 0.3, inner: 0.02 },
          { y: 0.2, outer: 0.3, inner: 0.02 },
        ],
      },
      material: "rubber",
      weight: { type: "measured", kg: 2 },
    },
    ports: { seat: partPort(0, 0, 0), tread: partPort(0, 0, 0), mark: partPort(0.3, 0.1, 0) },
  };
  const axle: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "hub",
    uses: { wheel: { part: wheel, detail: "low" }, hub: { part: hub } },
    joins: {
      mount: { type: "fixed", from: { use: "hub", name: "mount" }, to: { use: "wheel", name: "seat" } },
    },
    controls: { spin: { use: "hub", name: "spin" } },
    ports: { mark: { use: "wheel", name: "mark" }, base: { use: "hub", name: "base" } },
    bands: {
      road: {
        at: { use: "wheel", name: "tread" },
        axis: { use: "hub", name: "spin" },
        coaxialGap: 0,
        coaxialAngle: 0,
        radius: 0.3,
        interval: [0.02, 0.18],
        material: "rubber",
      },
    },
  };
  const axleCompiled = AutoMovieGeometryModel.assemblePart({
    id: "axle",
    root: { part: axle },
  });
  assert.ok(axleCompiled.success);
  assert.equal(axleCompiled.value.joints.length, 1);
  assert.ok(nclose(axleCompiled.value.bands.road!.centerOffset, 0.1, 1e-12));
  assert.ok(nclose(axleCompiled.value.bands.road!.width, 0.16, 1e-12));
  const axleReader = AutoMovieGeometryModel.preparePart(axleCompiled.value, {
    ports: ["mark"],
    controls: ["spin"],
  });
  assert.ok(axleReader.success);
  const axleTurned = axleReader.value.pose({ spin: 90 });
  assert.ok(axleTurned.success);
  assert.ok(nclose(axleTurned.value.ports.mark!.xyz[0], 0, 1e-12));
  assert.ok(nclose(axleTurned.value.ports.mark!.xyz[1], 0.13, 1e-12));
  assert.ok(nclose(axleTurned.value.ports.mark!.xyz[2], -0.3, 1e-12));

  const carrier = densityBlock(2, 0.02, 0.6, {
    west: partPort(-0.5, 0.01, 0),
    east: partPort(0.5, 0.01, 0),
  });
  const pairedAxles: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "carrier",
    uses: { carrier: { part: carrier }, left: { part: axle }, right: { part: axle } },
    joins: {
      west: { type: "fixed", from: { use: "carrier", name: "west" }, to: { use: "left", name: "base" } },
      east: { type: "fixed", from: { use: "carrier", name: "east" }, to: { use: "right", name: "base" } },
    },
    ports: { leftMark: { use: "left", name: "mark" }, rightMark: { use: "right", name: "mark" } },
    controls: { leftSpin: { use: "left", name: "spin" }, rightSpin: { use: "right", name: "spin" } },
    bands: { leftRoad: { use: "left", name: "road" }, rightRoad: { use: "right", name: "road" } },
  };
  const pairedCompiled = AutoMovieGeometryModel.assemblePart({
    id: "pair",
    root: { part: pairedAxles },
  });
  assert.ok(pairedCompiled.success);
  assert.equal(pairedCompiled.value.joints.length, 2);
  const pairedReader = AutoMovieGeometryModel.preparePart(pairedCompiled.value, {
    ports: ["leftMark", "rightMark"],
    controls: ["leftSpin", "rightSpin"],
  });
  assert.ok(pairedReader.success);
  const leftOnly = pairedReader.value.pose({ leftSpin: 90 });
  assert.ok(leftOnly.success);
  assert.ok(nclose(leftOnly.value.ports.leftMark!.xyz[0], -0.5, 1e-12));
  assert.ok(nclose(leftOnly.value.ports.leftMark!.xyz[1], 0.15, 1e-12));
  assert.ok(nclose(leftOnly.value.ports.leftMark!.xyz[2], -0.3, 1e-12));
  assert.ok(nclose(leftOnly.value.ports.rightMark!.xyz[0], 0.8, 1e-12));
  assert.ok(nclose(leftOnly.value.ports.rightMark!.xyz[1], 0.15, 1e-12));
  assert.ok(nclose(leftOnly.value.ports.rightMark!.xyz[2], 0, 1e-12));

  // A second hinge on the same flange is rejected as a conflicting parent / loop.
  const doubleHinge = AutoMovieGeometryModel.assemblePart({
    id: "double-hinge",
    root: {
      part: {
        ...hub,
        joins: {
          spin: { type: "hinge", from: { use: "base", name: "bearing" }, to: { use: "flange", name: "pivot" }, range: "endless" },
          extraSpin: { type: "hinge", from: { use: "base", name: "guide" }, to: { use: "flange", name: "tail" }, range: "endless" },
        },
      },
    },
  });
  assert.ok(!doubleHinge.success);
  assert.ok(doubleHinge.errors.some((e) => e.kind === "conflict"));

  // 4. Two-dial instrument: authoring-order independence, exact 1.992 kg mass and quarter turn.
  const plate = densityBlock(0.16, 0.02, 0.16, { foot: partPort(0, -0.01, 0), seat: partPort(0, 0.01, 0) });
  const pin = densityBlock(0.02, 0.04, 0.02, { foot: partPort(0, -0.02, 0), tip: partPort(0, 0.02, 0) });
  const stand: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "plate",
    uses: { pin: { part: pin }, plate: { part: plate } },
    joins: { stem: { type: "fixed", from: { use: "plate", name: "seat" }, to: { use: "pin", name: "foot" } } },
    ports: { foot: { use: "plate", name: "foot" }, axle: { use: "pin", name: "tip" } },
  };
  const dialFace = densityBlock(0.12, 0.01, 0.02, { hub: partPort(0, -0.005, 0), mark: partPort(0.05, 0.005, 0) });
  const dial: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "stand",
    uses: { stand: { part: stand }, face: { part: dialFace } },
    joins: { turn: { type: "hinge", from: { use: "stand", name: "axle" }, to: { use: "face", name: "hub" }, range: [-120, 120] } },
    ports: { base: { use: "stand", name: "foot" }, mark: { use: "face", name: "mark" } },
    controls: { turn: { joint: "turn" }, brake: { channel: "brake" } },
    rig: {
      channels: [{ id: "brake", unit: "share", range: { least: 0, most: 1 }, rest: 0 }],
      couplings: [{ type: "latch", id: "lock", locked: { of: "turn" }, by: { of: "brake" }, free: { least: 0, most: 0.5 } }],
    },
  };
  const instPanel = densityBlock(0.6, 0.02, 0.24, { left: partPort(-0.15, 0.01, 0), right: partPort(0.15, 0.01, 0) });
  const makeInstrument = (reverseOrder: boolean): IAutoMoviePartAssembly => ({
    type: "assembly",
    base: "panel",
    uses: reverseOrder
      ? { right: { part: dial }, left: { part: dial }, panel: { part: instPanel } }
      : { panel: { part: instPanel }, left: { part: dial }, right: { part: dial } },
    joins: reverseOrder
      ? {
          r: { type: "fixed", from: { use: "panel", name: "right" }, to: { use: "right", name: "base" } },
          l: { type: "fixed", from: { use: "panel", name: "left" }, to: { use: "left", name: "base" } },
        }
      : {
          l: { type: "fixed", from: { use: "panel", name: "left" }, to: { use: "left", name: "base" } },
          r: { type: "fixed", from: { use: "panel", name: "right" }, to: { use: "right", name: "base" } },
        },
    controls: {
      lhs: { use: "left", name: "turn" },
      lhsBrake: { use: "left", name: "brake" },
      rhs: { use: "right", name: "turn" },
    },
    ports: { leftMark: { use: "left", name: "mark" }, rightMark: { use: "right", name: "mark" } },
  });
  const instA = AutoMovieGeometryModel.assemblePart({ id: "instrument", root: { part: makeInstrument(false) } });
  const instB = AutoMovieGeometryModel.assemblePart({ id: "instrument", root: { part: makeInstrument(true) } });
  assert.ok(instA.success && instB.success);
  assert.ok(nclose(instA.value.model.properties!.mass, 1.992, 1e-12));
  assert.deepEqual(instA.value.model.properties, instB.value.model.properties);
  assert.equal(Object.keys(instA.value.solids).length, 7);
  const instReader = AutoMovieGeometryModel.preparePart(instA.value, {
    ports: ["leftMark", "rightMark"],
    controls: ["lhs", "lhsBrake", "rhs"],
  });
  assert.ok(instReader.success);
  // A brake that stays engaged (1 > 0.5) keeps lhs where the move finds it.
  const locked = instReader.value.pose({ lhs: 90, lhsBrake: 1 }, { lhsBrake: 1 });
  assert.ok(!locked.success && locked.value !== null);
  assert.equal(locked.value.values.lhs, 0);
  // Releasing brake (brake = 0) allows lhs = 90 to move leftMark to (-0.15, 0.08, -0.05).
  const released = instReader.value.pose({ lhs: 90, lhsBrake: 0 });
  assert.ok(released.success);
  assert.ok(nclose(released.value.ports.leftMark!.xyz[0], -0.15, 1e-12));
  assert.ok(nclose(released.value.ports.leftMark!.xyz[1], 0.08, 1e-12));
  assert.ok(nclose(released.value.ports.leftMark!.xyz[2], -0.05, 1e-12));
  assert.ok(nclose(released.value.ports.rightMark!.xyz[0], 0.2, 1e-12));
  assert.ok(nclose(released.value.ports.rightMark!.xyz[1], 0.08, 1e-12));
  assert.ok(nclose(released.value.ports.rightMark!.xyz[2], 0, 1e-12));

  // 5. Follower cycle and two conflicting drivers.
  const arm = densityBlock(0.1, 0.01, 0.02, { hub: partPort(0, -0.005, 0) });
  const twinBase = densityBlock(0.3, 0.02, 0.1, {
    a: partPort(-0.08, 0.01, 0),
    b: partPort(0.08, 0.01, 0),
  });
  const cyclic = AutoMovieGeometryModel.assemblePart({
    id: "cycle",
    root: {
      part: {
        type: "assembly",
        base: "base",
        uses: { base: { part: twinBase }, x: { part: arm }, y: { part: arm } },
        joins: {
          ja: { type: "hinge", from: { use: "base", name: "a" }, to: { use: "x", name: "hub" }, range: [-90, 90], drive: "follower" },
          jb: { type: "hinge", from: { use: "base", name: "b" }, to: { use: "y", name: "hub" }, range: [-90, 90], drive: "follower" },
        },
        controls: { ja: { joint: "ja" }, jb: { joint: "jb" } },
        rig: {
          couplings: [
            { type: "sum", id: "ab", terms: [{ coordinate: { of: "ja" }, factor: 1 }, { coordinate: { of: "jb" }, factor: -1 }], range: { least: 0, most: 0 } },
            { type: "sum", id: "ba", terms: [{ coordinate: { of: "jb" }, factor: 1 }, { coordinate: { of: "ja" }, factor: -1 }], range: { least: 0, most: 0 } },
          ],
        },
      },
    },
  });
  assert.ok(!cyclic.success);
  assert.ok(cyclic.errors.some((e) => e.kind === "cycle"));

  const conflictingDrive = AutoMovieGeometryModel.assemblePart({
    id: "conflict-driver",
    root: {
      part: {
        type: "assembly",
        base: "base",
        uses: { base: { part: twinBase }, x: { part: arm }, y: { part: arm } },
        joins: {
          lead: { type: "hinge", from: { use: "base", name: "a" }, to: { use: "x", name: "hub" }, range: [-90, 90], drive: "independent" },
          follow: { type: "hinge", from: { use: "base", name: "b" }, to: { use: "y", name: "hub" }, range: [-90, 90], drive: "independent" },
        },
        controls: { lead: { joint: "lead" }, follow: { joint: "follow" } },
        rig: {
          couplings: [
            { type: "sum", id: "mirror", terms: [{ coordinate: { of: "follow" }, factor: 1 }, { coordinate: { of: "lead" }, factor: 1 }], range: { least: 0, most: 0 } },
          ],
        },
      },
    },
  });
  assert.ok(!conflictingDrive.success);
  assert.ok(conflictingDrive.errors.some((e) => e.kind === "conflict"));
});

test("enforces mass allocation budgets, radial fits, rolling bands, reversals, and precompiled reuse", (): void => {
  // 1. Assembly totalKg residual allocation vs oversubscription vs replacement wheel weight increase.
  const chassis: IAutoMoviePartLeaf = {
    type: "leaf",
    element: { shape: { type: "box", width: 1, height: 0.1, depth: 0.5 }, weight: { type: "measured", kg: 4 } },
    ports: { mount: partPort(0, 0.05, 0), trim: partPort(0, -0.05, 0) },
  };
  const allocatedShell: IAutoMoviePartLeaf = {
    type: "leaf",
    element: { shape: { type: "box", width: 0.5, height: 0.1, depth: 0.5 }, weight: { type: "allocated", share: 1 } },
    ports: { base: partPort(0, -0.05, 0) },
  };
  const badge: IAutoMoviePartLeaf = {
    type: "leaf",
    element: { shape: { type: "sphere", radius: 0.05 }, weight: { type: "drawing" } },
    ports: { base: partPort(0, 0.05, 0) },
  };
  const budgeted = AutoMovieGeometryModel.assemblePart({
    id: "budgeted",
    root: {
      part: {
        type: "assembly",
        base: "chassis",
        uses: { chassis: { part: chassis }, shell: { part: allocatedShell }, badge: { part: badge } },
        joins: {
          s: { type: "fixed", from: { use: "chassis", name: "mount" }, to: { use: "shell", name: "base" } },
          b: { type: "fixed", from: { use: "chassis", name: "trim" }, to: { use: "badge", name: "base" } },
        },
        totalKg: 7,
      },
    },
  });
  assert.ok(budgeted.success);
  assert.ok(nclose(budgeted.value.model.properties!.mass, 7, 1e-12));
  // Drawn-only badge contributes zero mass and zero collider.
  assert.equal(Object.keys(budgeted.value.solids).length, 2);
  assert.equal(budgeted.value.unweighed.length, 1);

  // Oversubscribed totalKg (known 4 kg > totalKg 3 kg) is refused.
  const oversubscribed = AutoMovieGeometryModel.assemblePart({
    id: "oversubscribed",
    root: {
      part: {
        type: "assembly",
        base: "chassis",
        uses: { chassis: { part: chassis }, shell: { part: allocatedShell } },
        joins: { s: { type: "fixed", from: { use: "chassis", name: "mount" }, to: { use: "shell", name: "base" } } },
        totalKg: 3,
      },
    },
  });
  assert.ok(!oversubscribed.success);
  assert.ok(oversubscribed.errors.some((e) => e.producer === "model.mass" && e.kind === "range"));

  // Nonzero residual with no allocated recipient is refused.
  const noRecipient = AutoMovieGeometryModel.assemblePart({
    id: "no-recipient",
    root: {
      part: {
        type: "assembly",
        base: "chassis",
        uses: { chassis: { part: chassis } },
        joins: {},
        totalKg: 10,
      },
    },
  });
  assert.ok(!noRecipient.success);
  assert.ok(noRecipient.errors.some((e) => e.producer === "model.mass" && e.kind === "range"));

  // 2. Radial fit clearance validation (admissible vs out-of-band vs mismatched spec).
  const pilotLeaf: IAutoMoviePartLeaf = {
    type: "leaf",
    element: { shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 }, weight: { type: "measured", kg: 1 } },
    ports: {
      out: partPort(0, 0.05, 0, "support", [0, 0, 0, 1], { spec: "iso-h7", radius: 0.01, clearance: [0, 0.0005] }),
    },
  };
  const boreLeaf = (radius: number, spec: string = "iso-h7"): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: { shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 }, weight: { type: "measured", kg: 1 } },
    ports: {
      in: partPort(0, -0.05, 0, "base", [0, 0, 0, 1], { spec, radius, clearance: [0, 0.0004] }),
    },
  });
  const fitOk = AutoMovieGeometryModel.assemblePart({
    id: "fit-ok",
    root: {
      part: {
        type: "assembly",
        base: "pilot",
        uses: { pilot: { part: pilotLeaf }, bore: { part: boreLeaf(0.0102) } },
        joins: { m: { type: "fixed", from: { use: "pilot", name: "out" }, to: { use: "bore", name: "in" } } },
      },
    },
  });
  assert.ok(fitOk.success);
  const fitTight = AutoMovieGeometryModel.assemblePart({
    id: "fit-tight",
    root: {
      part: {
        type: "assembly",
        base: "pilot",
        uses: { pilot: { part: pilotLeaf }, bore: { part: boreLeaf(0.0106) } },
        joins: { m: { type: "fixed", from: { use: "pilot", name: "out" }, to: { use: "bore", name: "in" } } },
      },
    },
  });
  assert.ok(!fitTight.success);
  assert.deepEqual(fitTight.errors.map(({ kind, segments }) => [kind, ...segments]), [
    ["range", "root", "joins", "m"],
  ]);
  const fitMismatch = AutoMovieGeometryModel.assemblePart({
    id: "fit-mismatch",
    root: {
      part: {
        type: "assembly",
        base: "pilot",
        uses: { pilot: { part: pilotLeaf }, bore: { part: boreLeaf(0.0102, "din-other") } },
        joins: { m: { type: "fixed", from: { use: "pilot", name: "out" }, to: { use: "bore", name: "in" } } },
      },
    },
  });
  assert.ok(!fitMismatch.success);
  assert.deepEqual(fitMismatch.errors.map(({ kind, segments }) => [kind, ...segments]), [
    ["conflict", "root", "joins", "m"],
  ]);

  // 3. Incoming mount on a moving jaw is rejected as an unapproved reversal.
  const jawAssembly: IAutoMoviePartAssembly = {
    type: "assembly",
    base: "body",
    uses: {
      body: { part: densityBlock(0.2, 0.04, 0.2, { hinge: partPort(0, 0.02, 0, "support") }) },
      jaw: { part: densityBlock(0.15, 0.02, 0.08, { pin: partPort(0, -0.01, 0, "base"), gripBase: partPort(0, 0.01, 0, "base") }) },
    },
    joins: { clamp: { type: "hinge", from: { use: "body", name: "hinge" }, to: { use: "jaw", name: "pin" }, range: [0, 45] } },
    ports: { base: { use: "jaw", name: "gripBase" } },
  };
  const reversedMount = AutoMovieGeometryModel.assemblePart({
    id: "reversed-jaw",
    root: {
      part: {
        type: "assembly",
        base: "mount",
        uses: {
          mount: { part: densityBlock(0.2, 0.02, 0.2, { seat: partPort(0, 0.01, 0, "support") }) },
          gripper: { part: jawAssembly },
        },
        joins: { m: { type: "fixed", from: { use: "mount", name: "seat" }, to: { use: "gripper", name: "base" } } },
      },
    },
  });
  assert.ok(!reversedMount.success);
  assert.ok(reversedMount.errors.some((e) => e.kind === "unsupported"));

  // 4. Endless slide and empty rolling band interval are rejected.
  const badSlide = AutoMovieGeometryModel.assemblePart({
    id: "bad-slide",
    root: {
      part: {
        type: "assembly",
        base: "a",
        uses: {
          a: { part: densityBlock(0.1, 0.1, 0.1, { out: partPort(0, 0.05, 0) }) },
          b: { part: densityBlock(0.1, 0.1, 0.1, { in: partPort(0, -0.05, 0) }) },
        },
        joins: { s: { type: "slide", from: { use: "a", name: "out" }, to: { use: "b", name: "in" }, range: "endless" } },
      },
    },
  });
  assert.ok(!badSlide.success);
  assert.ok(badSlide.errors.some(({ kind, segments }) =>
    kind === "unsupported" && segments.join(".") === "root.joins.s.range",
  ));
  const emptyBand = AutoMovieGeometryModel.assemblePart({
    id: "empty-band",
    root: { part: {
      ...jawAssembly,
      bands: {
        tread: {
          at: { use: "jaw", name: "pin" }, axis: { joint: "clamp" },
          radius: 0.04, interval: [0, 0], material: "steel", coaxialGap: 0, coaxialAngle: 0,
        },
      },
    } },
  });
  assert.ok(!emptyBand.success);
  assert.deepEqual(emptyBand.errors.map(({ kind, segments }) => [kind, ...segments]), [
    ["range", "root", "bands", "tread", "interval"],
  ]);

  // 5. Precompiled child reuse via resolveCompiled shares geometry without rebuilding.
  const wheelCompiled = AutoMovieGeometryModel.assemblePart({
    id: "shared-wheel",
    root: {
      part: {
        type: "leaf",
        element: { shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 }, weight: { type: "measured", kg: 2 } },
        ports: { seat: partPort(0, -0.1, 0) },
      },
    },
  });
  assert.ok(wheelCompiled.success);
  let resolveCount: number = 0;
  const cart = AutoMovieGeometryModel.assemblePart({
    id: "cart",
    root: {
      part: {
        type: "assembly",
        base: "deck",
        uses: {
          deck: { part: densityBlock(1, 0.05, 0.5, { w: partPort(-0.4, 0.025, 0), e: partPort(0.4, 0.025, 0) }) },
          left: { part: { type: "reference", target: "part-model", id: "shared-wheel" } },
          right: { part: { type: "reference", target: "part-model", id: "shared-wheel" } },
        },
        joins: {
          w: { type: "fixed", from: { use: "deck", name: "w" }, to: { use: "left", name: "seat" } },
          e: { type: "fixed", from: { use: "deck", name: "e" }, to: { use: "right", name: "seat" } },
        },
      },
    },
    resolveCompiled: (id: string) => {
      if (id === "shared-wheel") {
        resolveCount += 1;
        return wheelCompiled.value;
      }
      return null;
    },
  });
  assert.ok(cart.success);
  assert.equal(resolveCount, 2);
  // Both wheel occurrences share the exact immutable geometry reference from the precompiled wheel.
  const wheelParts = cart.value.model.parts.filter(
    (part) => part.geometry === wheelCompiled.value.model.parts[0]!.geometry,
  );
  assert.equal(wheelParts.length, 2);
});

test("nesting a rigged assembly preserves scene.rig, attachedBone, skin joints, and transforms", (): void => {
  const childScene = {
    id: "pod",
    name: "pod",
    origin: "generated" as const,
    asset: null,
    body: null,
    materials: [
      {
        id: "alloy",
        name: "alloy",
        baseColor: AutoMovieGeometryMath.srgbHexToLinearColor("#666673"),
        metallic: 0.5,
        roughness: 0.4,
        emissive: null,
        opacity: 1,
        baseColorTexture: null,
      },
    ],
    rig: {
      root: { position: { x: 0, y: 0.2, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      rig: {
        type: "rig" as const,
        id: "pod-rig",
        links: [
          { id: "hub", mass: null, solids: [] },
          { id: "fin", mass: null, solids: [] },
        ],
        joints: [
          {
            id: "flap",
            parent: "hub",
            child: "fin",
            frame: { position: { x: 0, y: 0.3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: { type: "axes" as const, axes: [] },
          },
        ],
        channels: [{ id: "spread", unit: "share" as const, range: { least: 0, most: 1 }, rest: 0 }],
      },
    },
    parts: [
      {
        id: "casing",
        name: "casing",
        material: "alloy",
        attachedBone: "fin",
        transform: {
          translation: { x: 0.1, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
        geometry: { type: "primitive" as const, shape: { type: "box" as const, width: 0.2, height: 0.2, depth: 0.2 } },
      },
    ],
    outputs: [{ channel: "spread", factor: 0.5, to: { type: "scale" as const, part: "casing", axis: "y" as const } }],
  };
  const childRecord = suppliedModel(childScene);
  const parent = compile({
    ...panel,
    joints: [],
    sites: [],
    physics: null,
    parts: [
      { id: "stand", drawn: true, color: "#555555", roughness: 0.5, shape: { type: "box", width: 1, height: 1, depth: 1 } },
      { id: "mounted", drawn: true, shape: { type: "assembly", model: { type: "reference", target: "model", id: "pod" } } },
    ],
    assemblies: { 1: childRecord },
    connections: [
      { parent: { part: "stand", offset: { x: 2, y: 1, z: 0 } }, child: { part: "mounted" } },
    ],
  });
  assert.ok(parent.scene.rig, "parent scene must retain merged child rig");
  const nestedPart = parent.scene.parts.find((part) => part.name === "casing");
  assert.ok(nestedPart);
  assert.ok(nestedPart.attachedBone !== null, "nested bone attachment must be preserved");
  assert.ok(parent.scene.rig.rig.links.some((link) => link.id === nestedPart.attachedBone));
  // Bone-local transform stays bone-local without double-composing the assembly translation.
  assert.deepEqual(nestedPart.transform?.translation, { x: 0.1, y: 0, z: 0 });
  assert.ok(vclose(parent.scene.rig.root.position, { x: 2, y: 1.2, z: 0 }, 1e-12));
  assert.equal(parent.scene.outputs?.length, 1);
  assert.ok(parent.scene.rig.rig.channels?.some((ch) => ch.id === parent.scene.outputs![0]!.channel));
  assert.ok(validateModel({ model: parent.scene }).success);
});

test("standalone AutoMovieGeometryModel.assembleModel preserves skin/UV/morph data, rig, bone attachments, and reports missing or conflicting references with partial values", (): void => {
  const mat = {
    id: "shell-mat",
    name: "shell-mat",
    baseColor: AutoMovieGeometryMath.srgbHexToLinearColor("#998c80"),
    metallic: 0,
    roughness: 0.7,
    emissive: null,
    opacity: 1,
    baseColorTexture: null,
  };
  const rig = {
    root: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    rig: {
      type: "rig" as const,
      id: "figure-rig",
      links: [
        { id: "pelvis", mass: null, solids: [] },
        { id: "head", mass: null, solids: [] },
      ],
      joints: [
        {
          id: "neck",
          parent: "pelvis",
          child: "head",
          frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: { type: "axes" as const, axes: [] },
        },
      ],
      channels: [{ id: "blink", unit: "share" as const, range: { least: 0, most: 1 }, rest: 0 }],
    },
  };
  const mesh = {
    positions: new Float32Array([0, 0, 0, 0.2, 0, 0, 0, 0.2, 0]),
    normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
    uvs: new Float32Array([0, 0, 1, 0, 0, 1]),
    colors: new Float32Array([0.8, 0.7, 0.6, 0.8, 0.7, 0.6, 0.8, 0.7, 0.6]),
    indices: new Uint32Array([0, 1, 2]),
    skin: {
      joints: ["pelvis", "head"],
      boneIndices: new Uint16Array([0, 1, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0]),
      weights: new Float32Array([0.6, 0.4, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0]),
    },
    targets: [
      {
        name: "blink",
        indices: new Uint32Array([2]),
        positions: new Float32Array([0, -0.02, 0]),
        normals: null,
      },
    ],
  };

  const assembled = AutoMovieGeometryModel.assembleModel({
    id: "standalone-rigged",
    name: null,
    materials: [mat],
    rig,
    parts: [
      {
        id: "skin",
        name: "skin",
        geometry: { type: "mesh", mesh },
        material: "shell-mat",
        attachedBone: null,
        transform: null,
      },
      {
        id: "eye",
        name: "eye",
        geometry: { type: "primitive", shape: { type: "sphere", radius: 0.012 } },
        material: null,
        attachedBone: "head",
        transform: {
          translation: { x: 0.03, y: 0.05, z: 0.08 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
    outputs: [{ channel: "blink", factor: -1, to: { type: "scale", part: "eye", axis: "y" } }],
    fits: [{ parts: ["skin", "eye"], depth: 0.005 }],
  });
  assert.ok(assembled.success);
  assert.equal(assembled.value.name, null);
  assert.equal(assembled.value.rig?.rig.links.length, 2);
  assert.equal(assembled.value.parts[0]!.transform, null);
  assert.equal(assembled.value.parts[0]!.geometry.type, "mesh");
  assert.equal(assembled.value.parts[0]!.geometry.mesh.positions, mesh.positions);
  assert.equal(assembled.value.parts[0]!.geometry.mesh.skin!.weights, mesh.skin.weights);
  assert.equal(assembled.value.parts[0]!.geometry.mesh.targets![0]!.name, "blink");
  assert.equal(assembled.value.parts[1]!.attachedBone, "head");
  assert.equal(assembled.value.parts[1]!.material, null);
  assert.deepEqual(assembled.value.parts[1]!.transform?.translation, { x: 0.03, y: 0.05, z: 0.08 });
  assert.equal(assembled.value.outputs?.length, 1);
  assert.equal(assembled.value.fits?.length, 1);
  assert.ok(validateModel({ model: assembled.value }).success);

  // Missing references (bone, material, output channel, fit part) + malformed mesh on sibling part preserve usable partial model.
  const partial = AutoMovieGeometryModel.assembleModel({
    id: "partial-rigged",
    materials: [mat],
    rig,
    parts: [
      {
        id: "skin",
        name: "skin",
        geometry: {
          type: "mesh",
          mesh: {
            ...mesh,
            // One valid triangle plus one out-of-range triangle: vertex identity & weights preserved.
            indices: new Uint32Array([0, 1, 2, 0, 1, 99]),
          },
        },
        material: "shell-mat",
        attachedBone: null,
        transform: null,
      },
      {
        id: "bad-mesh",
        name: "bad-mesh",
        geometry: {
          type: "mesh",
          mesh: {
            positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]),
            normals: new Float32Array([0, 0, 1]),
            uvs: null,
            indices: new Uint32Array([0, 1, 2]),
            skin: null,
          },
        },
        material: "shell-mat",
        attachedBone: null,
        transform: null,
      },
      {
        id: "bad-refs",
        name: "bad-refs",
        geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
        material: "ghost-mat",
        attachedBone: "ghost-bone",
        transform: null,
      },
      {
        id: "part-skin-conflict",
        name: "part-skin-conflict",
        geometry: {
          type: "mesh",
          mesh: {
            positions: new Float32Array([0, 0, 0, 0.2, 0, 0, 0, 0.2, 0]),
            normals: null,
            uvs: null,
            indices: new Uint32Array([0, 1, 2]),
            skin: {
              joints: ["bad-refs"],
              binds: [identity()],
              boneIndices: new Uint16Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
              weights: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]),
            },
          },
        },
        material: "shell-mat",
        attachedBone: "head",
        transform: null,
      },
    ],
    outputs: [
      { channel: "missing-ch", factor: 1, to: { type: "scale", part: "bad-refs", axis: "x" } },
      { channel: "blink", factor: 1, to: { type: "scale", part: "bad-refs", axis: "y" } },
    ],
    fits: [{ parts: ["skin", "ghost-part"], depth: 0.01 }],
  });
  assert.equal(partial.success, false);
  assert.ok(partial.value !== null);
  assert.deepEqual(partial.value.parts.map((p) => p.id), ["skin", "bad-refs", "part-skin-conflict"]);
  assert.equal(partial.value.parts[0]!.geometry.type, "mesh");
  assert.equal(partial.value.parts[0]!.geometry.mesh.positions, mesh.positions);
  assert.equal(partial.value.parts[0]!.geometry.mesh.skin!.weights, mesh.skin.weights);
  assert.equal(partial.value.parts[0]!.geometry.mesh.indices!.length, 3);
  assert.equal(partial.value.parts[1]!.material, null);
  assert.equal(partial.value.parts[1]!.attachedBone, null);
  assert.equal(partial.value.parts[2]!.attachedBone, null);
  assert.equal(partial.value.outputs?.length, 1);
  assert.equal(partial.value.outputs![0]!.channel, "blink");
  assert.ok(
    partial.errors.some(
      (e) =>
        e.producer === "model.form" &&
        (e.via ?? []).some((hop) => hop.segments.join(".") === "parts.1.shape"),
    ),
  );
  assert.ok(partial.errors.some((e) => e.kind === "reference" && e.segments.join(".") === "parts.2.material"));
  assert.ok(partial.errors.some((e) => e.kind === "reference" && e.segments.join(".") === "parts.2.attachedBone"));
  assert.ok(partial.errors.some((e) => e.kind === "conflict" && e.segments.join(".") === "parts.3.attachedBone"));
  assert.ok(partial.errors.some((e) => e.kind === "reference" && e.segments.join(".") === "outputs.0.channel"));
  assert.ok(partial.errors.some((e) => e.kind === "reference" && e.segments.join(".") === "fits.0.parts.1"));

  // Empty parts or total part failure yields value: null.
  const empty = AutoMovieGeometryModel.assembleModel({ id: "empty", materials: [], parts: [] });
  assert.equal(empty.success, false);
  assert.equal(empty.value, null);
  assert.ok(empty.errors.some((e) => e.segments.join(".") === "parts"));
});

test("merging multiple nested rigged assemblies and applying root mount transforms preserves exact world placements without double transform", (): void => {
  const pod = AutoMovieGeometryModel.assembleModel({
    id: "pod",
    materials: [],
    rig: {
      root: { position: { x: 0, y: 0.25, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      rig: {
        type: "rig",
        id: "pod-rig",
        links: [
          { id: "base", mass: null, solids: [] },
          { id: "tip", mass: null, solids: [] },
        ],
        joints: [
          {
            id: "lift",
            parent: "base",
            child: "tip",
            frame: { position: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: { type: "axes", axes: [] },
          },
        ],
      },
    },
    parts: [
      {
        id: "beacon",
        name: "beacon",
        geometry: { type: "primitive", shape: { type: "box", width: 0.1, height: 0.1, depth: 0.1 } },
        material: null,
        attachedBone: "tip",
        transform: {
          translation: { x: 0.1, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  });
  assert.ok(pod.success);
  const podRecord = suppliedModel(pod.value);
  const mounted = compile({
    ...panel,
    joints: [],
    sites: [],
    physics: null,
    mount: {
      translation: { x: 10, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    parts: [
      { id: "deck", drawn: true, color: "#444444", roughness: 0.5, shape: { type: "box", width: 4, height: 0.2, depth: 1 } },
      { id: "leftPod", drawn: true, shape: { type: "assembly", model: { type: "reference", target: "model", id: "pod" } } },
      { id: "rightPod", drawn: true, shape: { type: "assembly", model: { type: "reference", target: "model", id: "pod" } } },
    ],
    assemblies: { 1: podRecord, 2: podRecord },
    connections: [
      { parent: { part: "deck", offset: { x: -1, y: 0.1, z: 0 } }, child: { part: "leftPod" } },
      { parent: { part: "deck", offset: { x: 1, y: 0.1, z: 0 } }, child: { part: "rightPod" } },
    ],
  });
  assert.ok(mounted.scene.rig);
  assert.ok(validateModel({ model: mounted.scene }).success);
  const beacons = mounted.scene.parts.filter((part) => part.name === "beacon");
  assert.equal(beacons.length, 2);
  assert.notEqual(beacons[0]!.attachedBone, beacons[1]!.attachedBone);
  const matrices = modelPartMatrices(mounted.scene);
  const worldPositions = beacons.map((part) => {
    const m = matrices.get(part)!;
    return { x: m[12]!, y: m[13]!, z: m[14]! };
  });
  // Left pod: mount(10,0,0) + conn(-1,0.1,0) + root(0,0.25,0) + joint(0,0.5,0) + local(0.1,0,0) = (9.1, 0.85, 0)
  // Right pod: mount(10,0,0) + conn(1,0.1,0) + root(0,0.25,0) + joint(0,0.5,0) + local(0.1,0,0) = (11.1, 0.85, 0)
  assert.ok(vclose(worldPositions[0]!, { x: 9.1, y: 0.85, z: 0 }, 1e-12));
  assert.ok(vclose(worldPositions[1]!, { x: 11.1, y: 0.85, z: 0 }, 1e-12));

  // Declared joint ownership conflicting with attachedBone reports conflict and preserves partial part.
  const conflict = modelResult("model.assembly", (issues) =>
    assembleModel(
      {
        ...panel,
        physics: null,
        parts: [{ id: "leaf", drawn: true, color: "#666666", roughness: 0.6, shape: { type: "box", width: 1, height: 1, depth: 1 } }],
        partBindings: { 0: { attachedBone: "base" } },
        skinRig: pod.value.rig!,
      },
      (shape, physical, index) => issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
      issues,
    ),
  );
  assert.equal(conflict.success, false);
  assert.ok(conflict.value !== null);
  assert.equal(conflict.value.scene.parts[0]!.attachedBone, null);
  assert.ok(conflict.errors.some((e) => e.kind === "conflict" && e.segments.join(".") === "parts.0.attachedBone"));
});

test("Preserve authored arc ends and bound repeated bend and inset searches", (): void => {
  // 1. arcStation preserves authored end angles like 30.1 deg, negative and wrapped equivalents,
  // and refuses angles just outside the interval.
  const arcShape = {
    type: "path" as const,
    points: [
      {
        center: { x: 0, y: 0 },
        radii: { x: 1, y: 1 },
        from: 0,
        to: 30.1,
      },
    ],
    width: 0.1,
    thickness: 0.05,
  };
  const endDirect = arcStation(arcShape, { arc: 0, angle: 30.1 });
  const endNeg = arcStation(arcShape, { arc: 0, angle: 30.1 - 360 });
  const endWrap = arcStation(arcShape, { arc: 0, angle: 30.1 + 360 });
  const startDirect = arcStation(arcShape, { arc: 0, angle: 0 });
  assert.ok(vclose(endDirect.translation, endNeg.translation, 1e-12));
  assert.ok(vclose(endDirect.translation, endWrap.translation, 1e-12));
  assert.ok(vclose(startDirect.translation, { x: 1, y: 0, z: 0 }, 1e-12));
  assert.throws(() => arcStation(arcShape, { arc: 0, angle: 30.1001 }), /outside the selected arc/);
  assert.throws(() => arcStation(arcShape, { arc: 0, angle: -0.001 }), /outside the selected arc/);

  // 2. makeBends indexes pieces once instead of filtering all pieces for every bend (N=8 and 2N=16).
  const measureBends = (count: number): number => {
    let elementReads: number = 0;
    const pieces = Array.from({ length: count }, (_, i) => {
      const id: string = `bar-${i}`;
      return {
        get element() {
          ++elementReads;
          return { id };
        },
        part: { id: `${id}-0` },
      };
    });
    const placed = new Map(
      Array.from({ length: count }, (_, i) => [
        `bar-${i}`,
        {
          frame: identity(),
          bend: {
            hinges: [
              {
                id: `h-${i}`,
                parent: null,
                frame: identity(),
                travel: 15,
                rows: [{ leader: 0, follower: 0 }],
              },
            ],
            owners: [`h-${i}`],
          },
        },
      ]),
    );
    const owners: Map<string, string> = new Map();
    const bends = Array.from({ length: count }, (_, i) => ({ part: `bar-${i}` }));
    makeBends(
      {
        input: { bends } as unknown as IModelInput,
        layout: { placed, path: () => ["bends"] } as never,
        issues: { tell: () => {} } as never,
        owners,
        riders: new Map(),
        carrier: () => null,
        add: () => true,
      },
      pieces as never,
    );
    assert.equal(owners.size, count);
    return elementReads;
  };
  const reads8: number = measureBends(8);
  const reads16: number = measureBends(16);
  // Old O(B*P) scanned 64 and 256 times; single pass scans exactly 8 and 16 times.
  assert.equal(reads8, 8, `makeBends piece reads at 8: ${reads8}`);
  assert.equal(reads16, 16, `makeBends piece reads at 16: ${reads16}`);

  // Zero work when there are no bends.
  let unusedReads: number = 0;
  makeBends(
    {
      input: {} as unknown as IModelInput,
      layout: { placed: new Map(), path: () => [] } as never,
      issues: { tell: () => {} } as never,
      owners: new Map(),
      riders: new Map(),
      carrier: () => null,
      add: () => true,
    },
    [
      {
        get element() {
          ++unusedReads;
          return { id: "x" };
        },
        part: { id: "x-0" },
      },
    ] as never,
  );
  assert.equal(unusedReads, 0);

  // 3. intersectInsetPlanes bounds non-adjacent plane searches with a sound normal-offset hierarchy
  // while preserving parallel planes, reversed piece order, and exact inset faces.
  const measureInsetDrum = (sides: number): { readonly faceCount: number; readonly heightCalls: number } => {
    const pts = [];
    for (let i: number = 0; i < sides; ++i) {
      const a: number = (2 * Math.PI * i) / sides;
      const x: number = Math.cos(a);
      const z: number = Math.sin(a);
      pts.push({ x, y: -0.5, z }, { x, y: 0.5, z });
    }
    const cell = convexCell(pts);
    assert.ok(cell?.cell);
    const hull = cell.cell.hull;
    const prepared = prepareInsetPlanes(hull, 0.05);
    let heightCalls: number = 0;
    const countedPlanes = new Proxy(prepared.planes, {
      get(target, prop, receiver) {
        if (typeof prop === "string" && /^\d+$/.test(prop) && Number(prop) % 4 === 0)
          ++heightCalls;
        return Reflect.get(target, prop, receiver);
      },
    });
    const out = intersectInsetPlanes(hull, { ...prepared, planes: countedPlanes });
    assert.ok(out !== null);
    assert.equal(out.faces.length, hull.faces.length);
    return { faceCount: out.faces.length, heightCalls };
  };
  const inset8 = measureInsetDrum(8);
  const inset16 = measureInsetDrum(16);
  // 16-sided drum has 18 faces -> all-pairs would probe ~18*17 = 306 plane tests; bounded search prunes far faces.
  assert.ok(inset8.heightCalls < 90, `inset plane reads at 8 sides: ${inset8.heightCalls}`);
  assert.ok(inset16.heightCalls < 210, `inset plane reads at 16 sides: ${inset16.heightCalls}`);
});

test("propagates round guide drive through assembleModel, compilePartLine, finalizePartLine, and stated cord guides (#8853)", (): void => {
  // 1. assembleModel: positive propagation with static+sliding and static-only, passive omission,
  //    and negative rejection on negative friction / sliding > friction.
  const makeLineModel = (
    drive?: { readonly friction: number; readonly sliding?: number },
  ): IModelInput => ({
    ...panel,
    joints: [],
    sites: [],
    connections: [{ parent: { part: null }, child: { part: "leaf", align: { x: "min" } } }],
    lines: [
      {
        id: "belt",
        radius: 0.01,
        from: { part: null, offset: { x: 0, y: 0, z: 0 } },
        to: { part: null, offset: { x: 2, y: 0, z: 0 } },
        through: [
          {
            at: { part: null, offset: { x: 1, y: 0.5, z: 0 } },
            round: {
              radius: 0.1,
              axis: { x: 0, y: 0, z: 1 },
              side: { x: 0, y: 1, z: 0 },
              ...(drive !== undefined ? { drive } : {}),
            },
          },
        ],
      },
    ],
  });
  const passive = compile(makeLineModel(undefined));
  assert.equal(passive.model.spans[0]?.through?.[0]?.round?.drive, undefined);
  const driven = compile(makeLineModel({ friction: 0.5, sliding: 0.3 }));
  assert.deepEqual(driven.model.spans[0]?.through?.[0]?.round?.drive, { friction: 0.5, sliding: 0.3 });
  const staticOnly = compile(makeLineModel({ friction: 0.4 }));
  assert.deepEqual(staticOnly.model.spans[0]?.through?.[0]?.round?.drive, { friction: 0.4 });
  for (const badDrive of [
    { friction: -0.1 },
    { friction: Infinity },
    { friction: 0.4, sliding: -0.01 },
    { friction: 0.4, sliding: 0.5 },
  ]) {
    const failed = modelResult("model.assembly", (issues) =>
      assembleModel(
        makeLineModel(badDrive),
        (shape, physical, index) =>
          issues.take(modelForms({ shape, physical }), ["parts", index, "shape"]),
        issues,
      ),
    );
    assert.equal(failed.success, false);
    assert.ok(
      failed.errors.some((e) => e.segments.includes("drive")),
      JSON.stringify(failed.errors),
    );
  }

  // 2. compilePartLine + finalizePartLine: positive propagation and negative range rejection.
  const localFrames = new Map([["root", identity()]]);
  const resolveAnchor = (
    x: number,
    y: number,
  ) => ({
    link: "root",
    portFrame: { translation: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    occurrence: ["root"],
  });
  const okIssues = modelResult("model.line", (issues) => {
    const compiled = compilePartLine(
      "cord",
      "cord",
      {
        radius: 0.01,
        from: { at: { use: "a", name: "p" } },
        to: { at: { use: "b", name: "p" } },
        through: [
          {
            at: { at: { use: "c", name: "p" } },
            round: {
              radius: 0.1,
              axis: { x: 0, y: 0, z: 1 },
              side: { x: 0, y: 1, z: 0 },
              drive: { friction: 0.6, sliding: 0.2 },
            },
          },
        ],
      },
      (place) =>
        place.at.use === "a"
          ? resolveAnchor(0, 0)
          : place.at.use === "b"
            ? resolveAnchor(2, 0)
            : resolveAnchor(1, 0.5),
      localFrames,
      ["lines", "cord"],
      issues,
    );
    assert.ok(compiled !== null);
    return finalizePartLine(
      compiled.spec,
      "root",
      localFrames,
      new Map(),
      new Map(),
      () => "site",
    );
  });
  assert.equal(okIssues.success, true);
  assert.deepEqual(okIssues.value?.through?.[0]?.round?.drive, { friction: 0.6, sliding: 0.2 });

  const badPartLine = modelResult("model.line", (issues) =>
    compilePartLine(
      "cord",
      "cord",
      {
        radius: 0.01,
        from: { at: { use: "a", name: "p" } },
        to: { at: { use: "b", name: "p" } },
        through: [
          {
            at: { at: { use: "c", name: "p" } },
            round: {
              radius: 0.1,
              drive: { friction: 0.2, sliding: 0.4 },
            },
          },
        ],
      },
      (place) =>
        place.at.use === "a"
          ? resolveAnchor(0, 0)
          : place.at.use === "b"
            ? resolveAnchor(2, 0)
            : resolveAnchor(1, 0.5),
      localFrames,
      ["lines", "cord"],
      issues,
    ),
  );
  assert.equal(badPartLine.success, false);
  assert.equal(badPartLine.value, null);
  assert.ok(badPartLine.errors.some((e) => e.segments.includes("sliding")));

  // 3. Stated cord guides link remap & root-local center/axis/side transforms in
  //    nestStatedRig, scopeSkinRig, and stateAssemblyRig.
  const cord = {
    type: "cord" as const,
    id: "rope",
    closed: false,
    radius: 0.01,
    density: 0.1,
    stretch: 1000,
    bend: 0,
    twist: 0,
    damping: 0,
    material: "rope-mat",
    rest: new Float64Array([0, 0, 0, 1, 0, 0]),
    fixed: [{ link: "base", points: new Uint32Array([0]) }],
    guides: [
      {
        link: "base",
        center: { x: 1, y: 0, z: 0 },
        radius: 0.1,
        axis: { x: 0, y: 0, z: 1 },
        side: { x: 1, y: 0, z: 0 },
        drive: { friction: 0.5, sliding: 0.25 },
      },
      {
        link: "arm",
        center: { x: 0, y: 2, z: 0 },
        radius: 0.1,
        axis: null,
        side: null,
      },
    ],
  };
  const q90 = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
  const nested = nestStatedRig(
    {
      stated: { loose: [cord] },
      root: "base",
      rename: (id) => `sub/${id}`,
    },
    "carrier",
    { position: { x: 10, y: 0, z: 0 }, rotation: q90 },
    { position: { x: 10, y: 0, z: 0 }, rotation: q90 },
  );
  const nestedCord = nested.loose?.[0];
  assert.ok(nestedCord && nestedCord.type === "cord" && nestedCord.guides?.length === 2);
  assert.equal(nestedCord.guides[0]!.link, "carrier");
  assert.ok(nclose(nestedCord.guides[0]!.center.x, 10, 1e-12));
  assert.ok(nclose(nestedCord.guides[0]!.center.z, -1, 1e-12));
  assert.ok(nclose(nestedCord.guides[0]!.axis!.x, 1, 1e-12));
  assert.ok(nclose(nestedCord.guides[0]!.side!.z, -1, 1e-12));
  assert.deepEqual(nestedCord.guides[0]!.drive, { friction: 0.5, sliding: 0.25 });
  assert.equal(nestedCord.guides[1]!.link, "sub/arm");
  assert.deepEqual(nestedCord.guides[1]!.center, { x: 0, y: 2, z: 0 });

  const scoped = scopeSkinRig(
    {
      rig: {
        type: "rig",
        id: "skin",
        links: [{ id: "base", mass: null, solids: [] }, { id: "arm", mass: null, solids: [] }],
        joints: [],
        loose: [cord],
      },
      root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      readings: [],
      twists: [],
    },
    (id) => `skin/${id}`,
    (id) => `skin/${id}`,
  );
  const scopedCord = scoped.rig.rig.loose?.[0];
  assert.ok(scopedCord && scopedCord.type === "cord" && scopedCord.guides?.length === 2);
  assert.deepEqual(scopedCord.guides.map((g) => g.link), ["skin/base", "skin/arm"]);

  const statedResult = modelResult("model.assembly", (issues) =>
    stateAssemblyRig(
      { loose: [cord] },
      {
        link: (id) => (id === "base" ? "L0" : id === "arm" ? "L1" : null),
        coordinate: () => null,
        site: () => null,
        end: () => null,
        range: () => null,
        parts: () => [],
        frame: () => identity(),
        joint: () => null,
        parent: () => null,
        place: () => null,
        add: (id) => `asm/${id}`,
      },
      ["rig"],
      (row) => row,
      issues,
      () => new Set(),
    ),
  );
  assert.equal(statedResult.success, true);
  const statedCord = statedResult.value?.stated.loose?.[0];
  assert.ok(statedCord && statedCord.type === "cord" && statedCord.guides?.length === 2);
  assert.deepEqual(statedCord.guides.map((g) => g.link), ["L0", "L1"]);
});

test("validates ITerm.count positive safe integers before scaling and preserves signed factors and neighbors", (): void => {
  const drives = new Map<string, "independent" | "follower" | "passive">([
    ["driver", "independent"],
    ["driven", "follower"],
    ["other", "follower"],
  ]);
  const channels = new Map();
  const validGear = {
    type: "sum" as const,
    id: "gear",
    terms: [
      { coordinate: { of: "driven" }, factor: 36, count: true as const },
      { coordinate: { of: "driver" }, factor: 12, count: true as const },
    ],
    range: { least: 0, most: 0 },
  };
  const signedNeighbor = {
    type: "sum" as const,
    id: "signed",
    terms: [
      { coordinate: { of: "other" }, factor: 1 },
      { coordinate: { of: "driver" }, factor: -0.5 },
    ],
    range: { least: 0, most: 0 },
  };
  const ok = modelResult("model.assembly", (issues) =>
    resolvePartCouplings(
      [
        { row: validGear, path: ["rig", "couplings", 0] },
        { row: signedNeighbor, path: ["rig", "couplings", 1] },
      ],
      drives,
      new Map([["driver", "independent"]]),
      new Map(),
      channels,
      () => null,
      issues,
    ),
  );
  assert.equal(ok.success, true);
  assert.equal(ok.value?.laws.length, 2);
  const gearLaw = ok.value!.laws.find((l) => l.id === "driven")!;
  assert.equal(gearLaw.terms[0]!.type, "ratio");
  if (gearLaw.terms[0]!.type === "ratio") {
    assert.ok(nclose(gearLaw.terms[0]!.ratio, -12 / 36, 1e-12));
  }

  for (const badFactor of [0, -12, 1.5, Infinity]) {
    const bad = modelResult("model.assembly", (issues) =>
      resolvePartCouplings(
        [
          {
            row: {
              ...validGear,
              terms: [
                { coordinate: { of: "driven" }, factor: badFactor, count: true as const },
                { coordinate: { of: "driver" }, factor: 12, count: true as const },
              ],
            },
            path: ["rig", "couplings", 0],
          },
          { row: signedNeighbor, path: ["rig", "couplings", 1] },
        ],
        drives,
        new Map([["driver", "independent"]]),
        new Map(),
        channels,
        () => null,
        issues,
      ),
    );
    assert.equal(bad.success, false);
    assert.ok(
      bad.errors.some(
        (e) =>
          e.kind === "range" &&
          e.segments.at(-3) === "terms" &&
          e.segments.at(-2) === 0 &&
          e.segments.at(-1) === "factor",
      ),
      JSON.stringify(bad.errors),
    );
    // Independent neighbor coupling survives.
    assert.ok(bad.value?.laws.some((l) => l.id === "other"));

    const asmBad = modelResult("model.assembly", (issues) =>
      stateAssemblyCoupling(
        {
          ...validGear,
          terms: [
            { coordinate: { of: "driven" }, factor: 36, count: true as const },
            { coordinate: { of: "driver" }, factor: badFactor, count: true as const },
          ],
        },
        {
          link: () => null,
          coordinate: (id) => id,
          site: () => null,
          end: () => null,
          range: () => null,
          parts: () => [],
          frame: () => identity(),
          joint: () => null,
          parent: () => null,
          place: () => null,
          add: (id) => id,
        },
        ["rig", "couplings", 0],
        issues,
      ),
    );
    assert.equal(asmBad.success, false);
    assert.equal(asmBad.value, null);
    assert.ok(
      asmBad.errors.some(
        (e) =>
          e.kind === "range" &&
          e.segments.at(-3) === "terms" &&
          e.segments.at(-2) === 1 &&
          e.segments.at(-1) === "factor",
      ),
      JSON.stringify(asmBad.errors),
    );
  }
});
