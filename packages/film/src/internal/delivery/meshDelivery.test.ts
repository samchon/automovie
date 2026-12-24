import type { IAutoMovieFilmDeliveryMeshes, IAutoMovieMaterial, IAutoMovieMesh, IAutoMovieModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { meshDelivery } from "./meshDelivery";
import { modelMeshes } from "./modelMeshes";

const mesh: IAutoMovieMesh = { positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: [0, 1, 2], skin: null };
const at = (x: number) => ({ translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } });
const red: IAutoMovieMaterial = { id: "red", name: null, baseColor: { r: 1, g: 0, b: 0, a: 1 } as IAutoMovieMaterial["baseColor"],
  metallic: 0, roughness: 1, emissive: null, opacity: 1, baseColorTexture: null };

function deliver(input: Omit<IAutoMovieFilmDeliveryMeshes, "type">): ReturnType<typeof meshDelivery> {
  const flat = meshDelivery(input);
  assert.deepEqual(flat.lacks, []);
  return flat;
}

test("a sail with a skin, a morph target, a material and a mast needs no kind of its own", (): void => {
  const sail: IAutoMovieFilmDeliveryMeshes.IMesh = { id: "sail", parent: "boom", transform: at(2), material: red, mesh: { ...mesh,
    skin: { joints: ["sail", "mast"], binds: [at(0), at(1)], boneIndices: [0, 1, 0, 1, 0, 1], weights: [1, 0, 0.5, 0.5, 0, 1] },
    targets: [{ name: "gust", indices: [2], positions: [0, 0, 0.25], normals: null }] } };
  const { resources, features } = deliver({ id: "boat", frames: [{ id: "hull", transform: at(0) }, { id: "boom", parent: "hull", transform: at(1) }],
    meshes: [{ id: "mast", mesh, material: red }, sail] });
  const read = (path: string, property: string) => resources.filter((item) => item.path.join("/") === path && item.property === property)
    .map((item) => item.value);
  assert.deepEqual(read("boat/meshes/boat/mesh/sail", "parent"), ["boom"]);
  assert.deepEqual(read("boat/meshes/boat/frame/boom", "translation"), [[1, 0, 0]]);
  assert.deepEqual(read("boat/meshes/boat/mesh/sail/skin", "influences"), ["2"]);
  assert.deepEqual(read("boat/meshes/boat/mesh/sail/skin", "attributes/WEIGHTS"), [[1, 0, 0.5, 0.5, 0, 1]]);
  assert.deepEqual(read("boat/meshes/boat/mesh/sail/target/gust", "attributes/POSITION"), [[0, 0, 0.25]]);
  // Both meshes name the one material.
  assert.equal(resources.filter((item) => item.type === "material").length, 1);
  assert.deepEqual([...features].sort(), ["geometry", "hierarchy", "influences", "material", "morph", "skin"]);
});

test("a morph target tells by what it is weighed", (): void => {
  const weight = { factors: [{ coordinate: { of: "wind" }, curve: { points: [{ source: 0, output: 0 }, { source: 10, output: 1 }] } }] };
  const { resources, features } = deliver({ id: "flag", meshes: [{ id: "cloth", mesh: { ...mesh,
    targets: [{ name: "gust", positions: [0, 0, 0, 0, 0, 0, 0, 0, 0.25], normals: null, weight }] } }] });
  assert.ok([...features].includes("driver"));
  assert.deepEqual(resources.filter(({ property }) => property === "driver").map(({ value }) => JSON.parse(String(value))), [weight]);
});

test("a plain mesh keeps its three resources and no feature beyond its shape", (): void => {
  const { resources, features } = deliver({ id: "stone", meshes: [{ id: "body", mesh }] });
  assert.deepEqual(resources.map((item) => item.property), ["attributes/POSITION", "indices"]);
  assert.deepEqual([...features], ["geometry", "hierarchy"]);
});

test("says which link of the meshes leads nowhere, and delivers the rest", (): void => {
  const list = ({ resources }: ReturnType<typeof meshDelivery>) => resources.map((item) => `${item.path.at(-1)}/${item.property}`);
  const shape: string[] = ["b/attributes/POSITION", "b/indices"];
  const one = (part: Partial<IAutoMovieFilmDeliveryMeshes.IMesh>) => meshDelivery({ id: "a", meshes: [{ id: "b", mesh, ...part }] });
  for (const [flat, reason] of [
    [one({ parent: "arm" }), /absent frame "arm"/u],
    [one({ mesh: { ...mesh, skin: { joints: ["c"], binds: [at(0)], boneIndices: [0, 0, 0], weights: [1, 1, 1] } } }), /absent joint "c"/u],
    [meshDelivery({ id: "a", meshes: [{ id: "b", mesh }, { id: "b", mesh }] }), /name of its own/u],
  ] as const) {
    assert.deepEqual(list(flat), shape);
    assert.equal(flat.lacks.length, 1);
    assert.match(flat.lacks[0]!, reason);
  }
  // The first frame of the ring hangs on the object, and the second on the first.
  const ring = meshDelivery({ id: "a", frames: [{ id: "x", parent: "y", transform: at(0) }, { id: "y", parent: "x", transform: at(0) }], meshes: [] });
  assert.match(ring.lacks.join(), /^The parents of the frame "x"/u);
  assert.deepEqual(ring.resources.filter((item) => item.property === "parent").map((item) => [item.path.at(-1), item.value]), [["y", "x"]]);
  // The order of the frames says nothing.
  deliver({ id: "a", frames: [{ id: "x", parent: "y", transform: at(0) }, { id: "y", transform: at(0) }], meshes: [] });
});

test("a rigged model at rest hangs its parts on its joints", (): void => {
  const place = (x: number) => ({ position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
  const model = { id: "robot", materials: [red], skeleton: null, rig: { root: place(1), rig: {
    type: "rig", id: "robot", location: { file: "rigs.ts", line: 1, column: 1 },
    links: ["hips", "spine"].map((id) => ({ id, mass: null, solids: [] })),
    joints: [{ id: "waist", parent: "hips", child: "spine", frame: place(2), motion: { type: "axes", axes: [] } }],
  } }, parts: [{ id: "plate", name: null, geometry: { type: "mesh", mesh }, material: "red", attachedBone: "spine", transform: null }],
  } as unknown as IAutoMovieModel;
  const meshes = modelMeshes(model);
  assert.deepEqual(meshes.lacks, []);
  assert.deepEqual(meshes.frames?.map(({ id, parent }) => [id, parent]), [["hips", null], ["spine", "hips"]]);
  // Each link stands in the one that it hangs on.
  assert.deepEqual(meshes.frames?.map(({ transform }) => transform.translation.x), [1, 2]);
  assert.equal(meshes.meshes[0]?.parent, "spine");
  assert.equal(meshes.meshes[0]?.material, red);
  const bare = modelMeshes({ ...model, materials: [] });
  assert.match(bare.lacks.join(), /absent material "red"/u);
  assert.equal(bare.meshes[0]?.material, null);
});

test("a primitive part is delivered as its mesh with its material", (): void => {
  const model = { id: "crate", materials: [red], skeleton: null, parts: [{ id: "box", name: null, material: "red", attachedBone: null,
    transform: at(1), geometry: { type: "primitive", shape: { type: "box", width: 2, height: 1, depth: 1 } } }],
  } as unknown as IAutoMovieModel;
  const { lacks, ...meshes } = modelMeshes(model);
  assert.deepEqual(lacks, []);
  const [box] = meshes.meshes;
  assert.deepEqual([box?.id, box?.material, box?.transform], ["box", red, at(1)]);
  assert.equal(Math.max(...Array.from(box!.mesh.positions).filter((_, i) => i % 3 === 0)), 1);
  assert.ok([...deliver(meshes).features].includes("geometry"));
});

test("a part of smooth patches is delivered as its mesh, and one without a patch is told", (): void => {
  const atlas = { type: "bicubic-atlas", topologyDomain: "leaf", tolerance: 1e-4, maxCells: 64, maxVertices: 4096,
    controls: Array.from({ length: 16 }, (_, at) => ({ x: (at % 4) / 3, y: 0, z: Math.floor(at / 4) / 3 })),
    patches: [{ id: "leaf", controlIds: Array.from({ length: 16 }, (_, at) => at) }] };
  const model = { id: "plant", materials: [], skeleton: null, parts: [atlas, { ...atlas, patches: [] }].map((geometry, at) =>
    ({ id: `part-${at}`, name: null, material: null, attachedBone: null, transform: null, geometry })),
  } as unknown as IAutoMovieModel;
  const { lacks, meshes } = modelMeshes(model);
  assert.deepEqual(meshes.map(({ id }) => id), ["part-0"]);
  assert.ok(meshes[0]!.mesh.positions.length >= 12);
  assert.ok(lacks.length > 0 && lacks.every((lack) => lack.startsWith("The part \"part-1\" is not drawn whole")));
});
