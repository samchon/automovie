import { nclose, qclose, vclose } from "@automovie/config";
import type {
  IAutoMovieMesh, IAutoMovieMeshSkin, IAutoMovieModelElement, IAutoMovieModelPart,
  IAutoMovieModelShapeSkin, IAutoMovieTransform, IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectMeshTopology } from "../mesh-inspection/inspectMeshTopology";
import type { IModelInput } from "../model-runtime/IModelInput";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { invertFrame } from "../model-runtime/invertFrame";
import { modelReader } from "../model-runtime/modelReader";
import { validateModel } from "../model-validation/validateModel";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose, identity } from "../rigid-transforms/transform";
import { assembleTestModel } from "../test/model/assembleTestModel";
import { addScaled } from "../vectors/vector3";
import { skinForm } from "./skinForm";

function bar(id: string, from: Partial<IAutoMovieVector3>, to: Partial<IAutoMovieVector3>): IAutoMovieModelElement {
  return { id, shape: { type: "strut", radius: 0.1,
    from: { part: null, offset: from }, to: { part: null, offset: to } } };
}

function build(
  tubes: IAutoMovieModelShapeSkin["tubes"], parts: IModelInput["parts"], joints: IModelInput["joints"] = [],
  place: Pick<IModelInput, "origin" | "rig" | "stands"> = { stands: false },
): IModelRecord {
  return assembleTestModel({
    id: "sample", family: "animal", name: "sample", ...place, dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [{ id: "skin", shape: { type: "skin", tubes } }, ...parts],
    connections: [], sites: [], joints, materials: [], images: [], fragments: [], lines: [],
    physics: { mass: 12, material: "wood" },
  });
}

function sameFrame(a: IAutoMovieTransform, b: IAutoMovieTransform): void {
  assert.ok(vclose(a.translation, b.translation, 1e-12));
  assert.ok(qclose(a.rotation, b.rotation, 1e-12));
  assert.ok(vclose(a.scale, b.scale, 1e-12));
}

function drawing(parts: readonly IAutoMovieModelPart[]): IAutoMovieMesh & {
  skin: IAutoMovieMeshSkin & { binds: IAutoMovieTransform[] };
} {
  const coat = parts.find(({ id }) => id === "skin");
  assert.ok(coat?.geometry.type === "mesh" && coat.transform);
  sameFrame(coat.transform, identity());
  const mesh = coat.geometry.mesh;
  const skin = mesh.skin;
  assert.ok(skin?.binds);
  assert.equal(skin.joints.length, new Set(skin.joints).size);
  assert.equal(skin.binds.length, skin.joints.length);
  const width: number = skin.influences ?? 4;
  assert.equal(skin.weights.length, mesh.positions.length / 3 * width);
  assert.equal(skin.boneIndices.length, skin.weights.length);
  for (let i: number = 0; i < skin.weights.length; i += width) {
    let sum: number = 0;
    for (let k: number = i; k < i + width; ++k) {
      const index = skin.boneIndices[k]!;
      assert.ok(Number.isInteger(index) && index >= 0 && index < skin.joints.length);
      const weight = skin.weights[k]!;
      assert.ok(weight >= 0 && weight <= 1);
      sum += weight;
    }
    assert.ok(nclose(sum, 1, 1e-6));
  }
  return { ...mesh, skin: { ...skin, binds: skin.binds } };
}

function vertex(mesh: IAutoMovieMesh, x: number, y: number, z: number): number {
  for (let i: number = 0; i < mesh.positions.length; i += 3) {
    if (nclose(mesh.positions[i]!, x, 1e-12) && nclose(mesh.positions[i + 1]!, y, 1e-12) &&
      nclose(mesh.positions[i + 2]!, z, 1e-12)) return i / 3;
  }
  assert.fail(`Missing surface point (${x}, ${y}, ${z})`);
}

function weight(skin: IAutoMovieMeshSkin, vertex: number, name: string): number {
  let sum: number = 0;
  const width: number = skin.influences ?? 4;
  for (let i: number = vertex * width; i < (vertex + 1) * width; ++i)
    if (skin.joints[skin.boneIndices[i]!] === name) sum += skin.weights[i]!;
  return sum;
}

test("a reversed first bar retains its rest bind as the other half of the coat turns", (): void => {
  const record = build([{
    type: "chain", sides: 8, start: { share: 0.25 }, end: 0.5,
    bars: [{ part: "rear", across: 0.25, along: 0.125 }, { part: "front", across: 0.25, along: 0.125 }],
    joints: [{ across: 0.5, along: 0.25, steps: 2, reach: 1 }],
  }], [bar("front", {}, { z: 2 }), bar("rear", {}, { z: -2 })],
  [{ id: "bend", kind: "hinge", at: { part: null }, carries: ["front"], travel: 90 }],
  { stands: false, rig: { root: "rear" } });
  const rest = drawing(record.scene.parts);
  const verdict = validateModel({ model: record.scene });
  if (!verdict.success) assert.fail(JSON.stringify(verdict.errors));
  const topology = inspectMeshTopology(rest);
  assert.ok(topology.watertight && !topology.degenerate && topology.volume > 0);
  assert.ok(record.model.entity!.bodies.every((body) => !body.parts.includes("skin")));
  assert.ok(!Object.hasOwn(record.solids, "skin") && !Object.hasOwn(record.model.masses, "skin"));
  assert.deepEqual(rest.skin.joints, ["rear", "front"]);
  assert.equal(weight(rest.skin, vertex(rest, 0, 0, -3), "rear"), 1);
  assert.equal(weight(rest.skin, vertex(rest, 0, 0, 2.5), "front"), 1);
  assert.ok(nclose(weight(rest.skin, vertex(rest, 0.375, 0, -0.5), "rear"), 0.75, 1e-6));
  const reader = modelReader(record, { tables: ["pose"], sites: [] });
  for (const angle of [90, 0, 90]) {
    const result = reader.read({ type: "pose", state: { bend: [angle] } });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const { parts } = result.value;
    const mesh = drawing(parts);
    const skin = mesh.skin;
    assert.deepEqual(skin.joints, rest.skin.joints);
    const at: number = vertex(mesh, 0.5, 0, 0);
    let point: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    for (const [j, id] of skin.joints.entries()) {
      const bind = skin.binds[j]!;
      sameFrame(bind, record.scene.parts.find((part) => part.id === id)!.transform!);
      const pose = parts.find((part) => part.id === id)!.transform!;
      const delta = compose(pose, invertFrame(bind));
      const move = preparePoint({ position: delta.translation, rotation: delta.rotation });
      point = addScaled(point, move({ x: 0.5, y: 0, z: 0 }), weight(skin, at, id));
    }
    // One half stays at +X. A quarter turn takes the other half to -Z.
    assert.ok(vclose(point, angle ? { x: 0.25, y: 0, z: -0.25 } : { x: 0.5, y: 0, z: 0 }, 1e-12));
  }
});

test("a coat moves with its parts where the model stands on the floor about its own origin", (): void => {
  const tubes: IAutoMovieModelShapeSkin["tubes"] = [{
    type: "chain", sides: 8, bars: [{ part: "limb", across: 0.5, along: 0.25 }],
  }];
  const parts = [bar("limb", { y: 1 }, { y: 1, z: 2 })];
  const still = drawing(build(tubes, parts).model.parts);
  const record = build(tubes, parts, [], { stands: true, origin: { part: null, offset: { x: 2, z: -1 } } });
  const moved = drawing(record.model.parts);
  // The coat reaches farther down than its bar, so the model stands on it.
  let low: number = Infinity;
  for (let i: number = 1; i < still.positions.length; i += 3) low = Math.min(low, still.positions[i]!);
  assert.ok(low < 0.9);
  for (let i: number = 0; i < still.positions.length; i += 3) {
    assert.ok(nclose(moved.positions[i]!, still.positions[i]! - 2, 1e-12));
    assert.ok(nclose(moved.positions[i + 1]!, still.positions[i + 1]! - low, 1e-12));
    assert.ok(nclose(moved.positions[i + 2]!, still.positions[i + 2]! + 1, 1e-12));
  }
  sameFrame(moved.skin.binds[0]!, record.model.parts.find(({ id }) => id === "limb")!.transform!);
});

test("a coat goes below the floor where the model stands on a part inside it", (): void => {
  const tubes: IAutoMovieModelShapeSkin["tubes"] = [{
    type: "chain", sides: 8, bars: [{ part: "limb", across: 0.5, along: 0.25 }],
  }];
  const parts = [bar("limb", { y: 1 }, { y: 1, z: 2 })];
  const still = drawing(build(tubes, parts).model.parts);
  const record = build(tubes, parts, [], { stands: ["limb"] });
  const moved = drawing(record.model.parts);
  // The bar of 0.1 m radius lies at a height of 1, so all goes down by 0.9.
  for (let i: number = 1; i < still.positions.length; i += 3)
    assert.ok(nclose(moved.positions[i]!, still.positions[i]! - 0.9, 1e-3));
  assert.ok(moved.positions.some((y, i) => i % 3 === 1 && y < -0.1));
  sameFrame(moved.skin.binds[0]!, record.model.parts.find(({ id }) => id === "limb")!.transform!);
});

test("unequal spans bisect the turn and a second tube reuses the same rigid joint", (): void => {
  const section = { across: 0.5, along: 0.25 };
  const record = build([
    { type: "chain", sides: 8, bars: [{ part: "up", ...section }, { part: "out", ...section }],
      joints: [{ ...section, reach: 1, steps: 2 }] },
    { type: "chain", sides: 8, bars: [{ part: "tip", ...section }],
      before: { part: "out", reach: 0.5, steps: 1 } },
  ], [
    { id: "up", shape: { type: "strut", from: { part: null }, to: { part: null, offset: { y: 8 } },
      radius: 0.25, length: { radii: 8 } } },
    { id: "out", shape: { type: "strut", from: { part: "up", align: { y: "max" } },
      to: { part: null, offset: { y: 2, z: 3 } }, radius: 0.25 } },
    bar("tip", { y: 2, z: 4 }, { y: 2, z: 5 }),
  ]);
  const mesh = drawing(record.scene.parts);
  assert.deepEqual(mesh.skin.joints, ["up", "out", "tip"]);
  const offset: number = 0.25 * Math.SQRT1_2;
  const elbow: number = vertex(mesh, 0, 2 + offset, -offset);
  assert.ok(nclose(weight(mesh.skin, elbow, "out"), 0.5, 1e-6));
  assert.ok(nclose(weight(mesh.skin, vertex(mesh, 0.5, 2, 4), "out"), 0.5, 1e-6));
  assert.ok(inspectMeshTopology(mesh).watertight);
});

test("a buried limb starts on the body axis and hands off to distinct carriers at each end", (): void => {
  const record = build([{
    type: "chain", sides: 8, bars: [{ part: "limb", across: 0.25, along: 0.125 }],
    before: { part: "blade", reach: 1, steps: 2, within: { part: "body", depth: 2 } },
    after: { part: "foot", reach: 1, steps: 2 },
  }], [
    bar("body", { y: 1, z: -2 }, { y: 1, z: 2 }), bar("blade", {}, { z: 1 }),
    bar("limb", {}, { y: -2 }), bar("foot", { y: -2 }, { y: -2, z: 1 }),
  ]);
  const mesh = drawing(record.model.parts);
  assert.ok(inspectMeshTopology(mesh).watertight);
  for (const [y, id, share] of [
    [1, "body", 1], [0, "blade", 0.5], [-0.5, "blade", 0.25], [-1, "limb", 1],
    [-1.5, "foot", 0.25], [-2, "foot", 0.5],
  ] as const)
    assert.ok(nclose(weight(mesh.skin, vertex(mesh, 0.25, y, 0), id), share, 1e-6));
});

test("stated sections use model anchors, preserve all four influences and reject invalid sums", (): void => {
  const parts = ["a", "b", "c", "d"].map((id, x) => bar(id, { x }, { x, y: 2 }));
  const tube: IAutoMovieModelShapeSkin.ISections = {
    type: "sections", sides: 8, sections: [
      { at: { part: "a" }, perimeter: Math.PI, ratio: 1, influences: [{ part: "a", weight: 1 }] },
      { at: { part: "a", align: { y: "max" } }, across: 0.25, along: 0.5,
        influences: parts.map(({ id }) => ({ part: id, weight: 0.25 })) },
    ],
  };
  const mesh = drawing(build([tube], parts).model.parts);
  assert.equal(weight(mesh.skin, vertex(mesh, 0.5, 1, 0), "a"), 1);
  const at = vertex(mesh, 0.25, 2, 0);
  for (const { id } of parts) assert.ok(nclose(weight(mesh.skin, at, id), 0.25, 1e-6));
  for (const invalid of [0.999998, 1.1, -0.1])
    assert.throws(() => build([{ ...tube, sections: [
      { ...tube.sections[0]!, influences: [{ part: "a", weight: invalid }] }, tube.sections[1]!,
    ] }], parts), /weight/);
});

test("a convex cover diffuses heat across faces and splits coincident sources evenly", (): void => {
  const tube: IAutoMovieModelShapeSkin.ICover = { type: "cover", parts: ["box"], bones: ["left", "right"] };
  const box: IAutoMovieModelElement = { id: "box", shape: { type: "box", width: 2, height: 2, depth: 2 } };
  const stem = (id: string, x: number): IAutoMovieModelElement => bar(id, { x, y: -0.5 }, { x, y: 0.5 });
  for (const x of [0.5, 0]) {
    const mesh = drawing(build([tube], [box, stem("left", x), stem("right", -x)]).model.parts);
    const topology = inspectMeshTopology(mesh);
    assert.ok(topology.watertight && nclose(topology.volume, 8, 1e-6));
    for (let i: number = 0; i < mesh.positions.length / 3; ++i) {
      const w = weight(mesh.skin, i, "left");
      if (!x) assert.ok(nclose(w, 0.5, 1e-12));
      else if (mesh.positions[i * 3]! > 0) assert.ok(w > 0.5 && w < 1);
      else assert.ok(w > 0 && w < 0.5);
    }
  }
  assert.throws(() => build([tube], [box, stem("left", 3), stem("right", -3)]), /visible/);
});

test("a section and a cover follow any number of parts", (): void => {
  const parts = ["a", "b", "c", "d", "e", "f"].map((id, x) => bar(id, { x }, { x, y: 2 }));
  const section = drawing(build([{
    type: "sections", sides: 8, sections: [
      { at: { part: "a" }, across: 0.5, along: 0.5, influences: [{ part: "a", weight: 1 }] },
      { at: { part: "a", align: { y: "max" } }, across: 0.25, along: 0.5,
        influences: parts.map(({ id }, i) => ({ part: id, weight: (i + 1) / 21 })) },
    ],
  }], parts).model.parts);
  assert.equal(section.skin.influences, 6);
  assert.equal(weight(section.skin, vertex(section, 0.5, 1, 0), "a"), 1);
  for (const [i, { id }] of parts.entries())
    assert.ok(nclose(weight(section.skin, vertex(section, 0.25, 2, 0), id), (i + 1) / 21, 1e-6));

  // Eight stems, one toward each corner of the box, which leads there.
  const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => ({ x, y, z }))));
  const stems = corners.map(({ x, y, z }, i) =>
    bar(`stem-${i}`, { x: x / 2, y: y / 5, z: z / 2 }, { x: x / 2, y: y / 2, z: z / 2 }));
  const cover = drawing(build([{ type: "cover", parts: ["box"], bones: stems.map(({ id }) => id) }], [
    { id: "box", shape: { type: "box", width: 2, height: 2, depth: 2 } }, ...stems,
  ]).model.parts);
  assert.equal(cover.skin.influences, 8);
  for (const [i, { x, y, z }] of corners.entries()) {
    const shares: number[] = stems.map(({ id }) => weight(cover.skin, vertex(cover, x, y, z), id));
    assert.ok(shares.every((share) => share > 0));
    assert.equal(shares.indexOf(Math.max(...shares)), i);
  }
});

test("a corner of a cover that stands on a bone follows it alone", (): void => {
  const mesh = drawing(build([{ type: "cover", parts: ["box"], bones: ["left", "right"] }], [
    { id: "box", shape: { type: "box", width: 2, height: 2, depth: 2 } },
    bar("left", { x: 0.5 }, { x: 1, y: 1, z: 1 }), bar("right", { x: -0.5, y: -0.5 }, { x: -0.5, y: 0.5 }),
  ]).model.parts);
  assert.ok(nclose(weight(mesh.skin, vertex(mesh, 1, 1, 1), "left"), 1, 1e-6));
});

test("three ellipsoid sectors contribute one cover vertex per ring station and pole", (): void => {
  const sectors = [0, 120, 240].map((from): IAutoMovieModelElement => ({
    id: `sector-${from}`,
    shape: {
      type: "ellipsoid", radii: { x: 1, y: 0.7, z: 1 },
      latitudes: 6, longitudes: 6, arc: { from, to: from + 120 },
    },
  }));
  const mesh = drawing(build([{
    type: "cover", parts: sectors.map(({ id }) => id), bones: ["left", "right"],
  }], [
    ...sectors,
    bar("left", { x: 0.3, y: -0.25 }, { x: 0.3, y: 0.25 }),
    bar("right", { x: -0.3, y: -0.25 }, { x: -0.3, y: 0.25 }),
  ]).model.parts);
  assert.equal(mesh.positions.length / 3, 5 * 18 + 2);
  assert.ok(inspectMeshTopology(mesh).watertight);
});

test("covers that touch along a face draw one coat of several closed pieces", (): void => {
  const sectors = [0, 120].map((from): IAutoMovieModelElement => ({
    id: `sector-${from}`,
    shape: {
      type: "ellipsoid", radii: { x: 1, y: 0.7, z: 1 },
      latitudes: 6, longitudes: 6, arc: { from, to: from + 120 },
    },
  }));
  const mesh = drawing(build(sectors.map(({ id }): IAutoMovieModelShapeSkin.ICover =>
    ({ type: "cover", parts: [id], bones: ["axis"] })),
  [...sectors, bar("axis", { y: -0.25 }, { y: 0.25 })]).model.parts);
  // Seven stations on each of five rings and both poles, for each sector.
  assert.equal(mesh.positions.length / 3, 2 * (5 * 7 + 2));
  assert.ok(inspectMeshTopology(mesh).nonManifoldEdges > 0);
  assert.equal(weight(mesh.skin, 0, "axis"), 1);
});

test("missing joints, detached bars, overlapping blends and deforming carriers are refused", (): void => {
  const tube: IAutoMovieModelShapeSkin.IChain = {
    type: "chain", sides: 4, bars: [{ part: "a", across: 1, along: 1 }, { part: "b", across: 1, along: 1 }],
    joints: [{ steps: 1, reach: 1, across: 1, along: 1 }],
  };
  const a = bar("a", {}, { y: 2 });
  const b = bar("b", { y: 2 }, { y: 4 });
  assert.throws(() => build([{ ...tube, joints: [] }], [a, b]), /joint/);
  assert.throws(() => build([tube], [a, bar("b", { y: 3 }, { y: 4 })]), /meet/);
  assert.throws(() => build([{ ...tube, before: { part: "b", steps: 1, reach: 2 } }], [a, b]), /overlap/);
  assert.throws(() => build([{ ...tube, after: { part: "other", steps: 1, reach: 1 } }],
    [a, b, { id: "other", shape: { type: "skin", tubes: [tube] } }]), /rigid/);
});

test("accepts multi-cell rigid parts sharing one frame as skin joints and binds to their first cell", (): void => {
  const cuff: IAutoMovieModelElement = {
    id: "cuff",
    shape: {
      type: "tube",
      stations: [
        { y: 0, outer: 0.08, inner: 0.06 },
        { y: 0.14, outer: 0.08, inner: 0.06 },
      ],
    },
  };
  const palm: IAutoMovieModelElement = {
    id: "palm",
    shape: {
      type: "extrusion",
      outer: [{ center: { x: 0, y: 0 }, radii: { x: 0.07, y: 0.05 }, from: 0, to: 360 }],
      holes: [[{ center: { x: 0, y: 0 }, radii: { x: 0.04, y: 0.03 }, from: 0, to: 360 }]],
      depth: 0.1,
    },
  };
  const fold: IAutoMovieModelShapeSkin["tubes"] = [
    {
      type: "sections",
      sides: 8,
      sections: [
        {
          at: { part: null, offset: { y: 0.12 } },
          across: 0.07,
          along: 0.07,
          influences: [{ part: "cuff", weight: 1 }],
        },
        {
          at: { part: null, offset: { y: 0.18 } },
          across: 0.06,
          along: 0.04,
          influences: [{ part: "palm", weight: 1 }],
        },
      ],
    },
  ];
  const record: IModelRecord = assembleTestModel({
    id: "kote",
    family: "armor",
    name: "kote",
    stands: false,
    dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [cuff, palm, { id: "skin", shape: { type: "skin", tubes: fold } }],
    connections: [
      { parent: { part: null }, child: { part: "cuff" } },
      { parent: { part: null, offset: { y: 0.16 }, turn: { x: -90 } }, child: { part: "palm" } },
    ],
    sites: [],
    joints: [{ id: "wrist", kind: "hinge", at: { part: null, offset: { y: 0.15 } }, carries: ["palm"], travel: 30 }],
    materials: [],
    images: [],
    fragments: [],
    lines: [],
    physics: { mass: 1, material: "wood" },
  });
  const rest = drawing(record.scene.parts);
  const verdict = validateModel({ model: record.scene });
  if (!verdict.success) assert.fail(JSON.stringify(verdict.errors));
  assert.deepEqual(rest.skin.joints, [JSON.stringify(["cuff", 0]), JSON.stringify(["palm", 0])]);
  sameFrame(rest.skin.binds[0]!, record.scene.parts.find((p) => p.id === rest.skin.joints[0])!.transform!);
  sameFrame(rest.skin.binds[1]!, record.scene.parts.find((p) => p.id === rest.skin.joints[1])!.transform!);
});

test("skinForm cover binds shared bone slots once instead of per hull vertex", (): void => {
  const boneCount: number = 8;
  const boneIds: string[] = Array.from({ length: boneCount }, (_, i) => `b${i}`);
  const boxParts: IModelInput["parts"] = Array.from({ length: 6 }, (_, i) => ({
    id: `p${i}`,
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
  }));
  const boneParts: IModelInput["parts"] = boneIds.map((id, i) =>
    bar(id, { x: (i - 3.5) * 0.12, y: 0, z: 0 }, { x: (i - 3.5) * 0.12, y: 0.4, z: 0 }),
  );
  const record: IModelRecord = assembleTestModel({
    id: "cover-test",
    family: "case",
    name: "cover-test",
    stands: false,
    dimensions: {},
    provenance: { models: {}, bands: {}, figures: {}, units: {} },
    parts: [...boxParts, ...boneParts],
    connections: boxParts.map(({ id }, i) => ({
      parent: {
        part: null,
        offset: {
          x: Math.cos((i * Math.PI) / 3) * 0.4,
          y: (i % 2) * 0.3,
          z: Math.sin((i * Math.PI) / 3) * 0.4,
        },
        turn: { y: i * 17, x: i * 11 },
      },
      child: { part: id },
    })),
    sites: [],
    joints: [],
    materials: [],
    images: [],
    fragments: [],
    lines: [],
    physics: null,
  });
  const placements = new Map(
    record.scene.parts.map((p) => [
      p.id,
      {
        element: {
          id: p.id,
          shape: p.id.startsWith("b")
            ? { type: "strut" as const, radius: 0.1, from: { part: null }, to: { part: null, offset: { y: 0.4 } } }
            : { type: "box" as const, width: 0.2, height: 0.2, depth: 0.2 },
        },
        forms: [{
          geometry: p.geometry,
          frame: identity(),
          solid: {
            kind: "box" as const,
            id: p.id,
            material: "wood",
            halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
            transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          },
          volume: 0.008,
          centroid: { x: 0, y: 0, z: 0 },
          unit: { x: 0.0066, y: 0.0066, z: 0.0066 },
          inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
        }],
        frame: p.transform!,
      },
    ]),
  );
  let boneReads: number = 0;
  const trackedBones: string[] = [];
  for (let i: number = 0; i < boneCount; ++i) {
    const id: string = boneIds[i]!;
    Object.defineProperty(trackedBones, i, {
      enumerable: true,
      get(): string {
        ++boneReads;
        return id;
      },
    });
  }
  const built = skinForm(
    {
      type: "skin",
      tubes: [{ type: "cover", parts: boxParts.map(({ id }) => id), bones: trackedBones }],
    },
    (id) => placements.get(id)!,
  );
  assert.equal(built.geometry.type, "mesh");
  const mesh = built.geometry.mesh;
  assert.ok(mesh.skin);
  const vertexCount: number = mesh.positions.length / 3;
  assert.ok(vertexCount >= 20, `expected >= 20 hull vertices, got ${vertexCount}`);
  assert.equal(mesh.skin.joints.length, boneCount);
  // Old skinCover mapped bones for every hull vertex ((V + 2) * B >= 176 reads);
  // resolving shared bone slots once reads bones <= 3 * B = 24 times.
  assert.ok(boneReads <= 3 * boneCount, `expected <= ${3 * boneCount} bone reads, got ${boneReads}`);
});
