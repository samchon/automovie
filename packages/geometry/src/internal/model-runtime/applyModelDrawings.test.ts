import type {
  IAutoMovieCompiledModel,
  IAutoMovieCompilerQueryContext,
  IAutoMovieMesh,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieModelDrawingFinish,
  IAutoMovieModelDrawingTruncate,
  IAutoMovieModelElement,
  IAutoMovieModelMeshRequest,
  IAutoMovieModelPart,
  IAutoMovieModelPoint,
  IAutoMovieModelReader,
  IAutoMovieModelShape,
  IAutoMovieModelSolidsRequest,
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IModelForm } from "../model-form/IModelForm";
import { convexForm } from "../model-form/convexForm";
import { modelForms } from "../model-form/modelForms";
import { assembleTestModel } from "../test/model/assembleTestModel";
import { cross, dot, subtract } from "../vectors/vector3";
import type { IModelInput } from "./IModelInput";
import type { IModelPiece } from "./IModelPiece";
import type { IModelRecord } from "./IModelRecord";
import { ModelIssues } from "./ModelIssues";
import { applyModelDrawings } from "./applyModelDrawings";
import { assembleModel } from "./assembleModel";
import { bindModel } from "./bindModel";
import { modelKey } from "./modelKey";
import { modelReader } from "./modelReader";
import { modelResult } from "./modelResult";

type ISolidsRead = IAutoMovieModelReader.IBatch<readonly IAutoMovieModelSolidsRequest[]>[number];
type Finding = ModelIssues["errors"][number];

const panel: IModelInput = {
  id: "door", family: "panel", name: "door", stands: false, dimensions: {},
  provenance: { models: {}, bands: {}, figures: {}, units: {} },
  parts: [{ id: "leaf", features: { face: 0 }, shape: { type: "box", width: 2, depth: 0.2, height: 3 } }],
  connections: [{ parent: { part: null, offset: { x: 4 } }, child: { part: "leaf", align: { x: "min" } } }],
  sites: [{ id: "pull", at: { part: "leaf", align: { x: "max" } } }],
  joints: [{ id: "hinge", kind: "hinge", at: { part: null }, carries: ["leaf"], travel: 90 }],
  materials: [], images: [], fragments: [], lines: [], physics: { mass: 12, material: "wood" },
};
const bevel: IAutoMovieModelDrawing.IBevel = { type: "bevel", width: 2, height: 3, depth: 0.2, inset: 0.02 };

function compile(input: IModelInput): ReturnType<typeof modelResult<IModelRecord>> {
  return modelResult("model.assembly", (issues: ModelIssues): IModelRecord => assembleModel(
    input,
    (shape: IAutoMovieModelShape, physical: boolean): readonly IModelForm[] => issues.take(modelForms({ shape, physical })),
    issues,
  ));
}

test("a named feature moves once and changes only the display and publication key", (): void => {
  const original: IModelRecord = assembleTestModel(panel);
  assert.deepEqual(assembleTestModel({ ...panel, drawings: [] }), original);
  const input: IModelInput = { ...panel, drawings: [{ part: { path: ["leaf"], feature: "face" }, form: bevel }] };
  const detailed: IModelRecord = assembleTestModel(input);
  assert.notEqual(modelKey(detailed), modelKey(original));
  assert.deepEqual(assembleTestModel(input), detailed);
  assert.deepEqual(detailed.moments, original.moments);
  assert.deepEqual(detailed.model.masses, original.model.masses);
  assert.deepEqual(detailed.model.properties, original.model.properties);
  assert.deepEqual(detailed.model.cells, original.model.cells);
  assert.deepEqual(detailed.solids, original.solids);
  assert.deepEqual(detailed.joints, original.joints);
  assert.deepEqual(detailed.features, original.features);
  assert.deepEqual(detailed.sites, original.sites);
  assert.deepEqual(detailed.scene.parts, detailed.model.parts);
  assert.deepEqual(detailed.model.parts[0]!.transform, original.model.parts[0]!.transform);
  const readers: IAutoMovieModelReader[] = [original, detailed].map((record: IModelRecord): IAutoMovieModelReader => modelReader(record, { tables: ["solids", "mesh"], sites: [] }));
  for (const angle of [0, 45, 90]) {
    const [low, high]: ISolidsRead[] = readers.map(
      (reader: IAutoMovieModelReader): ISolidsRead => reader.read({ type: "solids", state: { hinge: [angle] } }),
    );
    assert.ok(low?.success && high?.success);
    assert.deepEqual(low.value, high.value);
  }
  const result: IAutoMovieModelReader.IBatch<[IAutoMovieModelMeshRequest]>[0] = readers[1]!.read({ type: "mesh", state: {}, part: "leaf" });
  assert.ok(result.success);
  const xs: number[] = Array.from(result.value.mesh.positions).filter((_: number, i: number): boolean => i % 3 === 0);
  assert.ok(Math.abs(Math.min(...xs) - 4) <= 1e-12 && Math.abs(Math.max(...xs) - 6) <= 1e-12);
});

test("the binder preserves selection, source ordinals and length units", (): void => {
  const fields: Record<string, unknown> = {
    ...panel, draw: { family: "panel" },
    drawings: [
      { part: "leaf", form: { ...bevel, inset: { dimension: "mass" } }, when: { axis: "cut", option: "plain" } },
      { part: "leaf", form: { ...bevel, inset: { dimension: "mass" } } },
      { part: "leaf", form: { ...bevel, width: { dimension: "width" } } },
    ],
  };
  const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration> = {
    id: "door",
    field: (name: string): Record<"value", unknown> | undefined => Object.hasOwn(fields, name) ? { value: fields[name] } : undefined,
  } as unknown as IAutoMovieCompilerQueryContext.IMember<IAutoMovieModelDeclaration>;
  const issues: ModelIssues = new ModelIssues();
  const input: ReturnType<typeof bindModel> = bindModel({} as IAutoMovieCompilerQueryContext, member, [], {
    dimensions: { width: 2, mass: 12 },
    provenance: { models: { cut: "edge" }, units: { width: "m", mass: "kg" }, bands: {}, figures: {} },
  }, (): never => assert.fail("local dimensions only"), issues);
  assert.deepEqual(issues.errors.map(({ segments }: Finding): Finding["segments"] => segments), [["drawings", 1, "form", "inset"]]);
  assert.match(issues.errors[0]!.reason, /Expected m.*kg/);
  assert.deepEqual(input.indices?.drawings, [2]);
  assert.deepEqual(assembleTestModel(input).model.parts,
    assembleTestModel({ ...panel, drawings: [{ part: "leaf", form: bevel }] }).model.parts);
});

test("reports absent, malformed and duplicate targets independently and keeps usable surfaces", (): void => {
  const result: ReturnType<typeof compile> = compile({ ...panel, drawings: [
    { part: "absent", form: bevel },
    { part: { path: ["leaf"], feature: "lost" }, form: bevel },
    { part: "leaf", form: { ...bevel, inset: 1 } },
    { part: "leaf", form: bevel },
    { part: { path: ["leaf"], feature: 0 }, form: bevel },
  ] });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind, segments }: Finding): (string | number)[] => [kind, ...segments]), [
    ["reference", "drawings", 0, "part"], ["reference", "drawings", 1, "part"],
    ["range", "drawings", 2, "form"], ["duplicate", "drawings", 4, "part"],
  ]);
  assert.equal(result.value.model.parts[0]!.geometry.type, "mesh");
  assert.deepEqual(result.value.solids, assembleTestModel(panel).solids);
});

test("one template drawing follows every copy or only its selected end", (): void => {
  const base: IModelInput = {
    ...panel, physics: null, joints: [], sites: [], connections: [],
    repeats: [{ parts: ["leaf"], count: 3, spacing: 3, course: { type: "line", along: "x", align: "min" } }],
  };
  const all: IModelRecord = assembleTestModel({ ...base, drawings: [{ part: "leaf", form: bevel }] });
  const last: IModelRecord = assembleTestModel({ ...base, drawings: [{ part: "leaf", form: bevel, copy: "last" }] });
  assert.deepEqual(all.model.parts.map((part: IAutoMovieModelPart): string => part.geometry.type), ["mesh", "mesh", "mesh"]);
  const original: IModelRecord = assembleTestModel(base);
  assert.deepEqual(last.model.parts.slice(0, 2), original.model.parts.slice(0, 2));
  assert.deepEqual(last.model.parts[2], all.model.parts[2]);
  assert.deepEqual(all.model.parts.map((p: IAutoMovieModelPart): IAutoMovieModelPart["transform"] => p.transform), last.model.parts.map((p: IAutoMovieModelPart): IAutoMovieModelPart["transform"] => p.transform));
});

/** A post of two cells, which stand on each other. */
const post: IModelInput = {
  ...panel, joints: [], sites: [], connections: [],
  parts: [{ id: "post", features: { cap: 1 }, shape: {
    type: "loft", outer: [-1, 0, 1].map((y: number): IAutoMovieModelPoint[] => [
      { x: -1, y, z: -1 }, { x: 1, y, z: -1 }, { x: 1, y, z: 1 }, { x: -1, y, z: 1 },
    ]),
  } }],
};

test("a form without a feature is the one surface of all cells and rides with them", (): void => {
  const input: IModelInput = {
    ...post,
    connections: [{ parent: { part: null, offset: { x: 4, y: 1 } }, child: { part: "post" } }],
    joints: [{ id: "hinge", kind: "hinge", at: { part: null }, carries: ["post"], travel: 90 }],
  };
  const original: IModelRecord = assembleTestModel(input);
  const form: IAutoMovieModelDrawing.IBevel = { type: "bevel", width: 2, height: 2, depth: 2, inset: 0.25 };
  const detailed: IModelRecord = assembleTestModel({ ...input, drawings: [{ part: "post", form }] });
  assert.deepEqual(detailed.solids, original.solids);
  assert.deepEqual(detailed.model.cells, original.model.cells);
  assert.deepEqual(detailed.moments, original.moments);
  assert.deepEqual(detailed.links, original.links);
  const seen: IAutoMovieModelPart[] = detailed.model.parts.filter(({ material }: IAutoMovieModelPart): boolean =>
    detailed.model.materials.find(({ id }) => id === material)!.opacity !== 0);
  assert.deepEqual(seen.map(({ id }: IAutoMovieModelPart): string => id), [original.model.parts[0]!.id]);
  // The surface stands about the part's middle at (4, 1, 0), not about that of its first cell.
  const poses: readonly (readonly [IAutoMovieModelReader.IState, readonly number[] | null])[] =
    [[{}, [4, 1, 0]], [{ hinge: [90] }, null]];
  for (const [state, centre] of poses) {
    const result = modelReader(detailed, { tables: ["mesh"], sites: [] })
      .read({ type: "mesh", state, part: seen[0]!.id });
    assert.ok(result.success);
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (const [i, value] of Array.from(result.value.mesh.positions).entries()) {
      low[i % 3] = Math.min(low[i % 3]!, value);
      high[i % 3] = Math.max(high[i % 3]!, value);
    }
    for (const axis of [0, 1, 2]) {
      assert.ok(Math.abs(high[axis]! - low[axis]! - 2) <= 1e-12);
      if (centre) assert.ok(Math.abs((high[axis]! + low[axis]!) / 2 - centre[axis]!) <= 1e-12);
    }
  }
});

/** The outside and the way back along the inside of a wall, closed at its first point. */
function wall(outside: readonly [number, number][], inside: readonly [number, number][]): IAutoMovieModelDrawing.IRevolve {
  return { type: "revolve", profile: [...outside, ...inside, outside[0]!].map(([x, y]) => ({ x, y })) };
}

for (const [name, stations, form, inside] of [
  // The wall of a bowl 0.3 across and 0.1 high.
  ["broad bowl", [{ y: 0, outer: 0.05, inner: 0.045 }, { y: 0.05, outer: 0.12, inner: 0.115 }, { y: 0.1, outer: 0.15, inner: 0.145 }],
    wall([[0.05, 0], [0.12, 0.05], [0.15, 0.1]], [[0.145, 0.1], [0.115, 0.05], [0.045, 0]]), 0.145],
  // The wall of a bottle 0.08 across with a neck of 0.026.
  ["narrow neck", [
    { y: 0, outer: 0.04, inner: 0.038 }, { y: 0.15, outer: 0.04, inner: 0.038 },
    { y: 0.2, outer: 0.013, inner: 0.011 }, { y: 0.25, outer: 0.013, inner: 0.011 },
  ], wall([[0.04, 0], [0.04, 0.15], [0.013, 0.2], [0.013, 0.25]],
    [[0.011, 0.25], [0.011, 0.2], [0.038, 0.15], [0.038, 0]]), 0.011],
] as const)
  test(`a ${name} of many cells is seen as one wall with an open mouth`, (): void => {
    const input: IModelInput = { ...panel, joints: [], sites: [], connections: [],
      parts: [{ id: "vessel", shape: { type: "tube", stations } }] };
    const original: IModelRecord = assembleTestModel(input);
    const detailed: IModelRecord = assembleTestModel({ ...input, drawings: [{ part: "vessel", form }] });
    assert.ok(original.model.parts.length > 18);
    assert.deepEqual(detailed.solids, original.solids);
    assert.deepEqual(detailed.moments, original.moments);
    const shown: IAutoMovieModelPart[] = detailed.model.parts.filter(({ material }) =>
      detailed.model.materials.find(({ id }) => id === material)!.opacity !== 0);
    assert.equal(shown.length, 1);
    const result = modelReader(detailed, { tables: ["mesh"], sites: [] }).read({ type: "mesh", state: {}, part: shown[0]!.id });
    assert.ok(result.success);
    const { positions } = result.value.mesh;
    const top: number = stations.at(-1)!.y;
    const least: number = Math.min(...stations.map(({ inner }) => inner));
    // No point of the rim lies within the mouth, and none anywhere within the bore.
    for (let i: number = 0; i < positions.length; i += 3) {
      const radius: number = Math.hypot(positions[i]!, positions[i + 2]!);
      assert.ok(radius >= least - 1e-9, `${radius}`);
      if (Math.abs(positions[i + 1]! - top) <= 1e-9) assert.ok(radius >= inside - 1e-9, `${radius}`);
    }
  });

test("a carton corner of two walls is seen as one sheet that turns round it", (): void => {
  const input: IModelInput = { ...panel, joints: [], sites: [], connections: [], parts: [{ id: "sheet", shape: {
    type: "extrusion", depth: 0.3,
    outer: [[0, -0.2], [0.003, -0.2], [0.003, 0], [0.2, 0], [0.2, 0.003], [0, 0.003]].map(([x, y]) => ({ x: x!, y: y! })),
  } }] };
  // Outside and inside of the sheet, which turns the corner in an arc of 5 mm about (0.005, -0.002).
  const outline = [
    [0.2, 0.003], [0.005, 0.003], [0.005 - 0.005 * Math.SQRT1_2, 0.005 * Math.SQRT1_2 - 0.002], [0, -0.002], [0, -0.2],
    [0.003, -0.2], [0.003, -0.002], [0.005 - 0.002 * Math.SQRT1_2, 0.002 * Math.SQRT1_2 - 0.002], [0.005, 0], [0.2, 0],
  ].map(([x, y]) => ({ x: x!, y: y! }));
  const original: IModelRecord = assembleTestModel(input);
  const detailed: IModelRecord = assembleTestModel({ ...input, drawings: [{ part: "sheet", form: { type: "sweep", sweep: {
    correspondence: "parameter",
    spine: { points: [{ x: 0, y: 0, z: -0.15 }, { x: 0, y: 0, z: 0.15 }], normal: { x: 1, y: 0, z: 0 } },
    stations: [{ at: 0, section: { type: "polygon", points: outline } }],
  } } }] });
  assert.ok(detailed.model.parts.length > 1);
  assert.deepEqual(detailed.solids, original.solids);
  assert.notEqual(detailed.model.parts[1]!.material, original.model.parts[1]!.material);
  const result = modelReader(detailed, { tables: ["mesh"], sites: [] })
    .read({ type: "mesh", state: {}, part: detailed.model.parts[0]!.id });
  assert.ok(result.success);
  const { positions } = result.value.mesh;
  for (let i: number = 0; i < positions.length; i += 3) {
    const [x, y] = [positions[i]!, positions[i + 1]!];
    // The sharp corner at (0, 0.003) that the two walls leave is gone.
    if (x < 0.005 && y > -0.002) assert.ok(Math.hypot(x - 0.005, y + 0.002) <= 0.005 + 1e-9);
  }
});

test("one finish follows the size of every part that it draws, whole or by the feature", (): void => {
  const form: IAutoMovieModelDrawingFinish = {
    type: "finish", bodies: [{ form: { type: "block", edge: 0.01, cut: true } }],
  };
  const input: IModelInput = {
    ...panel, joints: [], sites: [], connections: [],
    parts: [
      { id: "leaf", shape: { type: "box", width: 2, depth: 0.2, height: 3 } },
      { id: "twin", shape: { type: "box", width: 2, depth: 0.2, height: 3 } },
      { id: "rail", shape: { type: "box", width: 0.5, depth: 0.1, height: 0.3 } },
      ...post.parts,
    ],
  };
  const { parts }: IModelRecord["model"] = assembleTestModel({ ...input, drawings: [
    { part: "leaf", form }, { part: "twin", form }, { part: "rail", form },
    { part: { path: ["post"], feature: "cap" }, form },
  ] }).model;
  const drawn = parts.flatMap(({ id, geometry }) => geometry.type === "mesh" ? [{ id, mesh: geometry.mesh }] : []);
  const mesh = (id: string): IAutoMovieMesh => drawn.find((part) => part.id === id)!.mesh;
  const sizes = ({ positions }: IAutoMovieMesh): number[] => [0, 1, 2].map((axis) => {
    const values: number[] = Array.from(positions).filter((_: number, i: number): boolean => i % 3 === axis);
    return Math.max(...values) - Math.min(...values);
  });
  for (const [id, wanted] of [["leaf", [2, 3, 0.2]], ["rail", [0.5, 0.3, 0.1]]] as const)
    for (const [axis, size] of sizes(mesh(id)).entries()) assert.ok(Math.abs(size - wanted[axis]!) <= 1e-12);
  assert.equal(mesh("leaf"), mesh("twin"));
  // The upper of the two cells of the post is one metre high and stands on the origin.
  const cap: IAutoMovieMesh = parts.at(-1)!.geometry.type === "mesh" ? drawn.at(-1)!.mesh : assert.fail();
  const heights: number[] = Array.from(cap.positions).filter((_: number, i: number): boolean => i % 3 === 1);
  assert.ok(Math.abs(Math.min(...heights)) <= 1e-12 && Math.abs(Math.max(...heights) - 1) <= 1e-12);
});

test("a finish of a tube is seen as one wall and tells what its part cannot give", (): void => {
  const input: IModelInput = { ...panel, joints: [], sites: [], connections: [], parts: [{ id: "cup", shape: {
    type: "tube", arc: { from: 0, to: 90 }, stations: [{ y: 0, outer: 0.1, inner: 0.09 }, { y: 0.1, outer: 0.2, inner: 0.19 }],
  } }] };
  const form: IAutoMovieModelDrawingFinish = { type: "finish", bodies: [{ form: {
    type: "turned", wall: true, arc: { from: 0, to: 90 }, meridian: [[1, 0], [1, 1], [0, 1], [0, 0], [1, 0]],
  } }] };
  const { parts }: IModelRecord["model"] = assembleTestModel({ ...input, drawings: [{ part: "cup", form }] }).model;
  const { geometry }: IAutoMovieModelPart = parts[0]!;
  assert.ok(parts.length > 1 && geometry.type === "mesh");
  const { positions }: IAutoMovieMesh = geometry.mesh;
  for (let i: number = 0; i < positions.length; i += 3) {
    const [x, y, z] = [positions[i]!, positions[i + 1]!, positions[i + 2]!];
    assert.ok(x >= -1e-9 && z >= -1e-9);
    const outside: number = Math.hypot(x, z) - y;
    assert.ok(Math.abs(outside - 0.1) <= 1e-9 || Math.abs(outside - 0.09) <= 1e-9);
  }
  // A solid part is all wall, so it takes the same finish. It has no rim to which a wall could flare.
  assert.ok(compile({ ...panel, drawings: [{ part: "leaf", form }] }).success);
  const flared: IAutoMovieModelDrawingFinish = { type: "finish", bodies: [{ form: { type: "turned", wall: true, meridian: [[1, 0, 0], [1, 1, 1]] } }] };
  const result: ReturnType<typeof compile> = compile({ ...panel, drawings: [{ part: "leaf", form: flared }] });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind, segments }: Finding): (string | number)[] => [kind, ...segments]),
    [["range", "drawings", 0, "form"]]);
  assert.deepEqual(result.value.model.parts, assembleTestModel(panel).model.parts);
});

test("a finish follows the wall that an oval loft or an extrusion states", (): void => {
  const drawn = (shape: IAutoMovieModelShape, form: IAutoMovieModelDrawingFinish): readonly IAutoMovieVector3[] => {
    const { parts }: IModelRecord["model"] = assembleTestModel({
      ...panel, joints: [], sites: [], connections: [], parts: [{ id: "one", shape }], drawings: [{ part: "one", form }],
    }).model;
    const { geometry }: IAutoMovieModelPart = parts[0]!;
    assert.ok(geometry.type === "mesh");
    const { positions }: IAutoMovieMesh = geometry.mesh;
    return Array.from({ length: positions.length / 3 }, (_, i) =>
      ({ x: positions[3 * i]!, y: positions[3 * i + 1]!, z: positions[3 * i + 2]! }));
  };
  const arc = { from: 30, to: 150 };
  // Outside and bore at the foot and at the rim. Their ovals differ, so no one scale gives them all.
  const [foot, rim] = [[[0.05, 0.04], [0.045, 0.038]], [[0.06, 0.06], [0.056, 0.055]]] as const;
  const sections = (k: 0 | 1) => ([[0, foot], [0.2, rim]] as const).map(([y, radii]) =>
    ({ y, arc, radius: { x: radii[k][0], z: radii[k][1] } }));
  const guard = drawn({ type: "loft", outer: sections(0), inner: sections(1) }, { type: "finish", bodies: [{ form: {
    type: "turned", wall: true, meridian: [[1, 0], [1, 1], [0, 1], [0, 0], [1, 0]],
  } }] });
  const seen: Set<string> = new Set();
  for (const { x, y, z } of guard) {
    const k: number = (y < 0.1 ? foot : rim).findIndex(([a, b]) => Math.abs(Math.hypot(x / a, z / b) - 1) <= 1e-9);
    assert.ok(k >= 0 && Math.min(Math.abs(y), Math.abs(y - 0.2)) <= 1e-9, `${x} ${y} ${z}`);
    const [a, b] = (y < 0.1 ? foot : rim)[k]!;
    const angle: number = Math.atan2(z / b, x / a) * 180 / Math.PI;
    assert.ok(angle >= 30 - 1e-9 && angle <= 150 + 1e-9, `${angle}`);
    seen.add(`${y < 0.1} ${k}`);
  }
  assert.equal(seen.size, 4);

  const sheath = drawn({
    type: "extrusion", depth: 0.02, wall: { thickness: 0.003 },
    outer: [[-0.02, -0.035], [0.02, -0.035], [0.02, 0.035], [-0.02, 0.035]].map(([x, y]) => ({ x: x!, y: y! })),
  }, { type: "finish", unit: "wall", bodies: [{ form: { type: "edge", round: 3, stations: [[0, 0], [1, 0]] } }] });
  // Three halves of the wall round each corner, about a point 4.5 mm within both of its sides.
  const corner = sheath.filter(({ x, y }) => x > 0.0155 + 1e-9 && y > 0.0305 + 1e-9);
  const reach: number = Math.max(...corner.map(({ x, y }) => Math.hypot(x - 0.0155, y - 0.0305)));
  assert.ok(Math.abs(reach - 0.0045) <= 1e-9, `${reach}`);
});

test("cells that break away one by one need a feature each and keep their sibling", (): void => {
  const input: IModelInput = {
    ...panel, joints: [], sites: [], connections: [],
    parts: [{ id: "post", features: { cap: 1 }, shape: {
      type: "pattern", element: { type: "box", width: 2, height: 1, depth: 2 },
      rule: {
        type: "lattice", step: { x: 2, y: 0, z: 0 }, row: { x: 0, y: 1, z: 0 },
        fill: { columns: 1, rows: 2 },
        loose: [[{ x: -1, y: -1 }, { x: 1, y: -1 }, { x: 1, y: 2 }, { x: -1, y: 2 }]],
      },
    } }],
    fragments: [{ id: "block", parts: ["post"], each: "loose" }],
  };
  const original: IModelRecord = assembleTestModel(input);
  const result: ReturnType<typeof compile> = compile({ ...input, drawings: [
    { part: "post", form: bevel },
    { part: { path: ["post"], feature: "cap" }, form: bevel },
  ] });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind, segments }: Finding): (string | number)[] => [kind, ...segments]), [
    ["unsupported", "drawings", 0, "part"],
  ]);
  assert.deepEqual(result.value.features, original.features);
  assert.deepEqual(result.value.model.cells, original.model.cells);
  assert.deepEqual(result.value.moments, original.moments);
  assert.deepEqual(result.value.solids, original.solids);
  assert.deepEqual(result.value.model.parts[0], original.model.parts[0]);
  assert.notDeepEqual(result.value.model.parts[1]!.geometry, original.model.parts[1]!.geometry);
});

test("a finish follows every cell that breaks away by itself and hides none", (): void => {
  // Two courses of blocks a metre long. The upper one is shifted by half a block and ends in two halves.
  const [wide, high, deep] = [1, 0.5, 0.2];
  const square = (left: number, low: number, right: number, top: number) =>
    [{ x: left, y: low }, { x: right, y: low }, { x: right, y: top }, { x: left, y: top }];
  const input: IModelInput = {
    ...panel, joints: [], sites: [], connections: [],
    parts: [{ id: "wall", shape: {
      type: "pattern", element: { type: "extrusion", depth: deep, outer: square(0, 0, wide, high) },
      rule: {
        type: "lattice", step: { x: wide, y: 0, z: 0 }, row: { x: 0, y: high, z: 0 }, shifts: [0, -0.5],
        fill: { outline: square(0, 0, 2 * wide, 2 * high) },
        loose: [square(0, 0, 2 * wide, 2 * high)],
      },
    } }],
    fragments: [{ id: "block", parts: ["wall"], each: "loose" }],
  };
  const form: IAutoMovieModelDrawingFinish = {
    type: "finish", bodies: [{ form: { type: "block", edge: 0.01, cut: true } }],
  };
  const original: IModelRecord = assembleTestModel(input);
  const detailed: IModelRecord = assembleTestModel({ ...input, drawings: [{ part: "wall", form }] });
  const box = ({ geometry, transform }: IAutoMovieModelPart): { centre: number[]; size: number[]; count: number } => {
    assert.ok(geometry.type === "mesh");
    const values = [0, 1, 2].map((axis) => Array.from(geometry.mesh.positions)
      .filter((_, i) => i % 3 === axis).map((value) => value + [transform!.translation.x, transform!.translation.y, transform!.translation.z][axis]!));
    return {
      centre: values.map((of) => (Math.min(...of) + Math.max(...of)) / 2),
      size: values.map((of) => Math.max(...of) - Math.min(...of)),
      count: new Set(Array.from({ length: values[0]!.length }, (_, i) => values.map((of) => of[i]!.toFixed(9)).join())).size,
    };
  };
  assert.equal(detailed.model.parts.length, 5);
  for (const [k, part] of detailed.model.parts.entries()) {
    const [plain, drawn] = [box(original.model.parts[k]!), box(part)];
    assert.equal(part.material, original.model.parts[k]!.material);
    for (const axis of [0, 1, 2]) {
      assert.ok(Math.abs(drawn.centre[axis]! - plain.centre[axis]!) < 1e-12);
      assert.ok(Math.abs(drawn.size[axis]! - plain.size[axis]!) < 1e-12);
    }
    // Each corner of a block with cut edges has three points.
    assert.deepEqual([plain.count, drawn.count], [8, 24]);
  }
  const widths: number[] = detailed.model.parts.map((part) => box(part).size[0]!).sort();
  for (const [k, width] of [wide / 2, wide / 2, wide, wide, wide].entries()) assert.ok(Math.abs(widths[k]! - width) < 1e-12);
  assert.deepEqual(detailed.model.cells, original.model.cells);
  assert.deepEqual(detailed.solids, original.solids);
});

test("weighted surfaces keep their original skin and bind frames", (): void => {
  const input: IModelInput = { ...panel, connections: [], joints: [], sites: [], parts: [
    { id: "coat", shape: { type: "skin", tubes: [{ type: "chain", sides: 8,
      bars: [{ part: "bar", across: 0.2, along: 0.3 }] }] } },
    { id: "bar", shape: { type: "strut", radius: 0.1, from: { part: null },
      to: { part: null, offset: { y: 3 } } } },
  ] };
  const result: ReturnType<typeof compile> = compile({ ...input, drawings: [{ part: "coat", form: bevel }] });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind }: Finding): IAutoMovieModelReader.Finding => kind), ["unsupported"]);
  assert.deepEqual(result.value, assembleTestModel(input));
});

/** Each triangle faces away from the interior and every directed edge has exactly one twin. */
function checkClosedCut({ positions, normals, indices }: IAutoMovieMesh, inside: IAutoMovieVector3): void {
  assert.ok(normals && indices && indices.length > 0);
  const edges: Set<string> = new Set();
  function vertex(values: ArrayLike<number>, i: number): IAutoMovieVector3 {
    return { x: values[3 * i]!, y: values[3 * i + 1]!, z: values[3 * i + 2]! };
  }
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: IAutoMovieVector3 = vertex(positions, indices[i]!);
    const b: IAutoMovieVector3 = vertex(positions, indices[i + 1]!);
    const c: IAutoMovieVector3 = vertex(positions, indices[i + 2]!);
    const area: IAutoMovieVector3 = cross(subtract(b, a), subtract(c, a));
    assert.ok(dot(area, subtract(a, inside)) > 0);
    const corners: string[] = [a, b, c].map(({ x, y, z }: IAutoMovieVector3): string => `${x},${y},${z}`);
    for (let j: number = 0; j < 3; ++j) {
      assert.ok(dot(area, vertex(normals, indices[i + j]!)) > 0);
      const edge: string = `${corners[j]}|${corners[(j + 1) % 3]}`;
      assert.ok(!edges.has(edge));
      edges.add(edge);
    }
  }
  for (const edge of edges) assert.ok(edges.has(edge.split("|").reverse().join("|")));
}

test("truncating convex cells preserves each original frame, axial support and swept solid", (): void => {
  const input: IModelInput = {
    ...panel, connections: [], sites: [],
    parts: [{ id: "leaf", shape: {
      type: "loft", outer: [-2, 0, 1].map((y: number): IAutoMovieModelPoint[] => [
        { x: -1, y, z: -1 }, { x: 1, y, z: -1 }, { x: 1, y, z: 1 }, { x: -1, y, z: 1 },
      ]),
    } }],
  };
  const original: IModelRecord = assembleTestModel(input);
  const form: IAutoMovieModelDrawingTruncate = { type: "truncate", share: 0.25 };
  const detailed: IModelRecord = assembleTestModel({ ...input, drawings: [{ part: "leaf", form }] });
  assert.deepEqual(assembleTestModel({ ...input, drawings: [{ part: "leaf", form }] }), detailed);
  assert.notEqual(modelKey(detailed), modelKey(original));
  assert.deepEqual(detailed.solids, original.solids);
  assert.deepEqual(detailed.moments, original.moments);
  assert.deepEqual(detailed.features, original.features);
  assert.deepEqual(detailed.model.cells, original.model.cells);
  assert.equal(detailed.model.parts.length, 2);
  const readers: IAutoMovieModelReader[] = [original, detailed].map((record: IModelRecord): IAutoMovieModelReader =>
    modelReader(record, { tables: ["solids"], sites: [] }));
  for (const angle of [90, 45, 0, 90]) {
    const [low, high]: ISolidsRead[] = readers.map(
      (reader: IAutoMovieModelReader): ISolidsRead => reader.read({ type: "solids", state: { hinge: [angle] } }),
    );
    assert.ok(low?.success && high?.success);
    assert.deepEqual(high.value, low.value);
  }
  for (const [i, part] of detailed.model.parts.entries()) {
    assert.deepEqual(part.transform, original.model.parts[i]!.transform);
    assert.ok(part.geometry.type === "mesh");
    checkClosedCut(part.geometry.mesh, { x: 0, y: i === 0 ? -1 : 0.5, z: 0 });
    const { positions }: IAutoMovieMesh = part.geometry.mesh;
    for (const axis of [0, 2]) {
      const values: number[] = Array.from(positions).filter((_: number, j: number): boolean => j % 3 === axis);
      assert.equal(Math.min(...values), -1);
      assert.equal(Math.max(...values), 1);
    }
    const ys: number[] = Array.from(positions).filter((_: number, j: number): boolean => j % 3 === 1);
    assert.equal(Math.min(...ys), i === 0 ? -2 : 0);
    assert.equal(Math.max(...ys), i === 0 ? 0 : 1);
    const top: number = Math.max(...ys);
    let diagonal: number = -Infinity;
    for (let j: number = 0; j < positions.length; j += 3)
      diagonal = Math.max(diagonal, positions[j]! + positions[j + 1]! + positions[j + 2]!);
    // The nearest cut point to the old positive corner lies on its shortest edge.
    assert.equal(diagonal, 2 + top - (i === 0 ? 0.5 : 0.25));
  }
  const single: IModelRecord = assembleTestModel({ ...input, drawings: [{ part: { path: ["leaf"], feature: 1 }, form }] });
  assert.deepEqual(single.model.parts, [original.model.parts[0], detailed.model.parts[1]]);
  const overlap: ReturnType<typeof compile> = compile({ ...input, drawings: [
    { part: { path: ["leaf"], feature: 1 }, form },
    { part: "leaf", form },
  ] });
  assert.ok(!overlap.success && overlap.value);
  assert.deepEqual(overlap.errors.map(({ kind }: Finding): IAutoMovieModelReader.Finding => kind), ["duplicate"]);
  assert.deepEqual(overlap.value.model.parts, single.model.parts);
});

test("truncating a non-cell or removing the whole edge retains the source with a finding", (): void => {
  const result: ReturnType<typeof compile> = compile({ ...panel, drawings: [
    { part: "leaf", form: { type: "truncate", share: 0.1 } },
  ] });
  assert.ok(!result.success && result.value);
  assert.deepEqual(result.errors.map(({ kind }: Finding): IAutoMovieModelReader.Finding => kind), ["unsupported"]);
  assert.deepEqual(result.value, assembleTestModel(panel));
  const input: IModelInput = { ...panel, connections: [], sites: [], parts: [{
    id: "leaf", shape: { type: "convex", points: [
      { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 },
      { x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: 3 },
    ] },
  }] };
  for (const share of [0, 0.5]) {
    const rejected: ReturnType<typeof compile> = compile({ ...input, drawings: [{ part: "leaf", form: { type: "truncate", share } }] });
    assert.ok(!rejected.success && rejected.value);
    assert.deepEqual(rejected.errors.map(({ kind }: Finding): IAutoMovieModelReader.Finding => kind), ["range"]);
    assert.deepEqual(rejected.value, assembleTestModel(input));
  }
  // Three vertices alone set a positive support. Only the origin can be cut.
  const resultWithCut: IModelRecord = assembleTestModel({
    ...input, drawings: [{ part: "leaf", form: { type: "truncate", share: 0.25 } }],
  });
  const { geometry }: IAutoMovieModelPart = resultWithCut.model.parts[0]!;
  assert.ok(geometry.type === "mesh");
  checkClosedCut(geometry.mesh, { x: 0.25, y: 0.5, z: 0.75 });
  const points: Set<string> = new Set();
  const { positions }: IAutoMovieMesh = geometry.mesh;
  for (let i: number = 0; i < positions.length; i += 3)
    points.add(`${positions[i]},${positions[i + 1]},${positions[i + 2]}`);
  assert.deepEqual(points, new Set(["1,0,0", "0,2,0", "0,0,3", "0.25,0,0", "0,0.5,0", "0,0,0.75"]));
});

test("truncating overlapping selections checks both ends and the cut before reading a hull", (): void => {
  const points: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
  ];
  const element: IAutoMovieModelElement = { id: "pair", shape: { type: "convex", points } };
  const form: IModelForm = convexForm(points);
  const cell: IAutoMovieCompiledModel.ICell = form.cell!;
  const reads: string[] = [];
  const group: IModelPiece[] = ["first", "last"].map((id: string): IModelPiece => ({
    element, frame: form.frame,
    part: { id, name: null, geometry: form.geometry, transform: form.frame, material: null, attachedBone: null },
    form: { ...form, cell: { ...cell, get hull(): IAutoMoviePhysicalHullFaces.IHull {
      reads.push(id);
      return cell.hull;
    } } },
  }));
  const features: Map<string | number, IModelPiece> = new Map(group.entries());
  const parts: IAutoMovieModelPart[] = group.map((piece: IModelPiece): IAutoMovieModelPart => piece.part);
  const cut: IAutoMovieModelDrawing.IForm = { type: "truncate", share: 0.25 };
  const drawings: IAutoMovieModelDrawing[] = [
    { part: { path: ["pair"], feature: 1 }, form: cut },
    { part: "pair", form: cut },
    { part: "pair", form: { type: "truncate", share: 0 } },
    { part: { path: ["pair"], feature: 0 }, form: cut },
    { part: "pair", form: { type: "truncate", share: 0.5 } },
  ];
  const issues: ModelIssues = new ModelIssues();
  applyModelDrawings(drawings, parts, {
    next: new Map([["pair", { value: { group, features }, next: new Map() }]]),
  }, (drawing: object): readonly (string | number)[] =>
    ["drawings", drawings.findIndex((candidate: IAutoMovieModelDrawing): boolean => candidate === drawing)], issues,
  { link: (): undefined => undefined, undrawn: (): never => assert.fail("a cut hides no cell") });
  assert.deepEqual(reads, ["last", "first"]);
  assert.deepEqual(issues.errors.map(({ kind, segments }: Finding): (string | number)[] => [kind, ...segments]), [
    ["duplicate", "drawings", 1, "part"],
    ["duplicate", "drawings", 2, "part"],
    ["range", "drawings", 2, "form", "share"],
    ["duplicate", "drawings", 4, "part"],
    ["range", "drawings", 4, "form", "share"],
  ]);
  assert.notDeepEqual(parts[0]!.geometry, form.geometry);
  assert.deepEqual(parts[0]!.geometry, parts[1]!.geometry);
});
