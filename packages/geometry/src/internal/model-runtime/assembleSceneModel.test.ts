import type { IAutoMovieMesh, IAutoMovieModelPart, IAutoMovieTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { srgbHexToLinearColor } from "../color-transfer/srgbColor/srgbHexToLinearColor";
import { assembleSceneModel } from "./assembleSceneModel";

const FORM_FIX: string = "Correct the dimensions, topology or placement of this form.";
const INPUT_FIX: string = "Correct the indicated model input and its declared references.";

const paint = {
  id: "paint",
  name: "paint",
  baseColor: srgbHexToLinearColor("#808080"),
  metallic: 0,
  roughness: 0.7,
  emissive: null,
  opacity: 1,
  baseColorTexture: null,
};

function meshOf(positions: number[], indices: number[]): IAutoMovieMesh {
  return { positions, normals: null, uvs: null, indices, skin: null };
}

function part(id: string, geometry: IAutoMovieModelPart["geometry"], transform: IAutoMovieTransform | null = null): IAutoMovieModelPart {
  return { id, name: id, geometry, material: null, attachedBone: null, transform };
}

function at(x: number, y: number, z: number, size: number = 1): IAutoMovieTransform {
  return { translation: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: size, y: size, z: size } };
}

/** A row of unit triangles in the plane z = 0 that share no corner, and the reads of its indices. */
function counted(triangles: number): { mesh: IAutoMovieMesh; reads: () => number } {
  let reads: number = 0;
  const indices: number[] = new Proxy(Array.from({ length: 3 * triangles }, (_, i) => i), {
    get: (list, key, self): unknown => {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(list, key, self);
    },
  });
  const positions: number[] = Array.from({ length: triangles }, (_, i) => [2 * i, 0, 0, 2 * i + 1, 0, 0, 2 * i, 1, 0]).flat();
  return { mesh: meshOf(positions, indices), reads: () => reads };
}

test("parts that share a mesh have it read once, and separate meshes once each", (): void => {
  const read = (count: number, triangles: number, separate: boolean): number => {
    const made = Array.from({ length: separate ? count : 1 }, () => counted(triangles));
    const result = assembleSceneModel({
      id: "row",
      materials: [],
      parts: [
        ...Array.from({ length: count }, (_, i) =>
          part(`piece${i}`, { type: "mesh", mesh: made[separate ? i : 0]!.mesh }, at(0, i, 0))),
        part("ground", { type: "primitive", shape: { type: "plane", width: 4, depth: 4 } }),
        part("crate", { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } }),
      ],
    });
    assert.ok(result.success);
    assert.equal(result.value.parts.length, count + 2);
    assert.equal(result.value.body, null);
    return made.reduce((sum, { reads }) => sum + reads(), 0);
  };
  // Each corner of a triangle is read once to admit it. A volume or a mass would read it again.
  for (const triangles of [2, 4]) {
    for (const count of [1, 8, 16]) assert.equal(read(count, triangles, false), 3 * triangles, `${count} shared`);
    for (const count of [8, 16]) assert.equal(read(count, triangles, true), 3 * triangles * count, `${count} separate`);
  }
});

test("a scene keeps its readable parts in order and tells each fault once at its own part", (): void => {
  const corners: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const broken: IAutoMovieMesh = meshOf(corners, [0, 1, 2, 0]);
  const partial: IAutoMovieMesh = meshOf(corners, [0, 1, 2, 0, 1, 9]);
  const ground: IAutoMovieModelPart["geometry"] = { type: "primitive", shape: { type: "plane", width: 4, depth: 2 } };
  const result = assembleSceneModel({
    id: "mixed",
    materials: [paint],
    parts: [
      part("broken", { type: "mesh", mesh: broken }),
      part("torn", { type: "mesh", mesh: partial }),
      { ...part("ground", ground, at(0, -1, 0)), material: "paint" },
      part("broken again", { type: "mesh", mesh: broken }),
      { ...part("crate", { type: "primitive", shape: { type: "box", width: 1, height: 2, depth: 3 } }), material: "ghost", attachedBone: "hand" },
      part("torn again", { type: "mesh", mesh: partial }, at(3, 0, 0)),
    ],
    outputs: [{ channel: "open", factor: 1, to: { type: "scale", part: "lid", axis: "x" } }],
    fits: [{ parts: ["crate", "lid"], depth: 0.01 }],
  });
  assert.equal(result.success, false);
  assert.equal(result.warnings, undefined);
  const whole = "Mesh attributes and triangles have incompatible lengths";
  const skipped = "Triangle 1 has an index outside the mesh, so it is skipped";
  const absent = "The model has no part of this name.";
  assert.deepEqual(
    result.errors.map(({ producer, kind, via, segments, value, reason, fix }) =>
      [producer, kind, (via ?? []).map((hop) => hop.segments), segments, value, reason, fix]),
    [
      ["model.form", "range", [["parts", 0, "shape"]], [], "mesh", whole, FORM_FIX],
      ["model.form", "range", [["parts", 1, "shape"]], ["mesh"], null, skipped, "Correct this field of the form."],
      ["model.form", "range", [["parts", 3, "shape"]], [], "mesh", whole, FORM_FIX],
      ["model.form", "range", [["parts", 5, "shape"]], ["mesh"], null, skipped, "Correct this field of the form."],
      ["model.assembly", "reference", [], ["parts", 4, "material"], "ghost", "Missing material ghost", INPUT_FIX],
      ["model.output", "reference", [], ["outputs", 0, "to", "part"], "lid", absent, INPUT_FIX],
      ["model.fit", "reference", [], ["fits", 0, "parts", 1], "lid", absent, INPUT_FIX],
      ["model.assembly", "reference", [], ["parts", 4, "attachedBone"], "hand",
        "attachedBone \"hand\" is not a link of this model's rig.", INPUT_FIX],
    ],
  );
  assert.ok(result.value);
  const torn = { type: "mesh", mesh: { ...partial, indices: Uint32Array.of(0, 1, 2) } } as const;
  assert.deepEqual(result.value.parts, [
    part("torn", torn),
    { ...part("ground", ground, at(0, -1, 0)), material: "paint" },
    part("crate", { type: "primitive", shape: { type: "box", width: 1, height: 2, depth: 3 } }),
    part("torn again", torn, at(3, 0, 0)),
  ]);
  assert.equal(result.value.parts[1]!.geometry, ground);
  assert.equal(result.value.parts[0]!.geometry, result.value.parts[3]!.geometry);
  assert.equal(result.value.outputs, undefined);
  assert.equal(result.value.fits, undefined);

  const none = assembleSceneModel({ id: "none", materials: [], parts: [part("broken", { type: "mesh", mesh: broken })] });
  assert.equal(none.success, false);
  assert.equal(none.value, null);
  assert.deepEqual(none.errors.map(({ reason }) => reason), [whole]);
});

test("a supplied part keeps the place, turn and size that it states", (): void => {
  const { mesh } = counted(1);
  // A quarter turn about Z.
  const rotation = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
  const stated: IAutoMovieTransform = { translation: { x: 1, y: 2, z: 3 }, rotation, scale: { x: 2, y: 0.5, z: 4 } };
  const result = assembleSceneModel({
    id: "sized",
    materials: [],
    parts: [
      part("sheet", { type: "mesh", mesh }, stated),
      part("ball", { type: "primitive", shape: { type: "sphere", radius: 1 } }, stated),
      part("ground", { type: "primitive", shape: { type: "plane", width: 1, depth: 1 } }, stated),
    ],
  });
  assert.ok(result.success);
  for (const { id, transform } of result.value.parts) {
    assert.ok(transform);
    assert.deepEqual([transform.translation, transform.scale], [stated.translation, stated.scale], id);
    for (const axis of ["x", "y", "z", "w"] as const)
      assert.ok(Math.abs(transform.rotation[axis] - rotation[axis]) < 1e-15, `${id} ${axis}`);
  }

  const flat = assembleSceneModel({ id: "flat", materials: [], parts: [part("sheet", { type: "mesh", mesh }, at(1, 0, 0, 0))] });
  assert.equal(flat.success, false);
  assert.deepEqual(flat.errors.map(({ segments, value }) => [segments, value]), [
    [["parts", 0, "transform", "scale", "x"], 0],
    [["parts", 0, "transform", "scale", "y"], 0],
    [["parts", 0, "transform", "scale", "z"], 0],
  ]);
});

test("a scene follows an edited shape and an edited buffer, and their return", (): void => {
  const shared: IAutoMovieMesh = meshOf([0, 0, 0, 1, 0, 0, 0, 1, 0], [0, 1, 2]);
  const read = (width: number) => assembleSceneModel({
    id: "edited",
    materials: [paint],
    parts: [
      part("left", { type: "mesh", mesh: shared }, at(-1, 0, 0)),
      part("crate", { type: "primitive", shape: { type: "box", width, height: 1, depth: 1 } }),
      part("right", { type: "mesh", mesh: shared }, at(1, 0, 0)),
    ],
  });
  const expected = (width: number) => [
    part("left", { type: "mesh", mesh: shared }, at(-1, 0, 0)),
    part("crate", { type: "primitive", shape: { type: "box", width, height: 1, depth: 1 } }),
    part("right", { type: "mesh", mesh: shared }, at(1, 0, 0)),
  ];
  for (const width of [1, 2, 1]) {
    const result = read(width);
    assert.ok(result.success);
    assert.deepEqual(result.value.parts, expected(width));
    for (const index of [0, 2]) {
      const { geometry } = result.value.parts[index]!;
      assert.ok(geometry.type === "mesh" && geometry.mesh === shared);
    }
  }
  // The caller's own buffer changes between two calls, which no kept result may hide.
  const indices = shared.indices as number[];
  indices[2] = 9;
  const torn = read(1);
  assert.equal(torn.success, false);
  assert.deepEqual(torn.value?.parts, [expected(1)[1]]);
  assert.deepEqual(torn.errors.filter(({ reason }) => reason === "Triangle index outside mesh")
    .map(({ via }) => via), [[{ segments: ["parts", 0, "shape"] }], [{ segments: ["parts", 2, "shape"] }]]);
  indices[2] = 2;
  const restored = read(1);
  assert.ok(restored.success);
  assert.deepEqual(restored.value.parts, expected(1));
});
