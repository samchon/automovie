import { AutoMovieEnginePhysicalHullFaces } from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { prepare } from "./prepare";

/** A 0.2 m cube declared as a convex cell, and a rod 0.1 m in radius and 0.2 m long. */
function cubeAndRod(): AutoMovieArchetype<never, never> {
  const corners: IAutoMovieVector3[] = [];
  for (const x of [-0.1, 0.1])
    for (const y of [-0.1, 0.1])
      for (const z of [-0.1, 0.1]) corners.push({ x, y, z });
  return new AutoMovieArchetypeBuilder<never, never>({
    name: "cube and short rod",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<never>("hulls", {}, undefined),
  })
    .convex("cell", corners, { x: 0, y: 0.1, z: 0 })
    .rod("stub", 0.1, { x: 0.5, y: 0, z: 0 }, { x: 0.5, y: 0.2, z: 0 })
    .build(1);
}

/** A rigid primitive part at the origin. */
function primitive(id: string, shape: IAutoMoviePrimitiveShape): IAutoMovieModelPart {
  return {
    id,
    geometry: { type: "primitive", shape },
    transform: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    attachedBone: null,
  } as IAutoMovieModelPart;
}

function read(parts: readonly IAutoMovieModelPart[]): IAutoMoviePhysicalShape[] {
  return prepare(parts)(parts, parts, false)();
}

describe("ArchetypeShapes.prepare", (): void => {
  test("builds each hull once and shares it across reads", (): void => {
    const model: AutoMovieArchetype<never, never> = cubeAndRod();
    const reader = prepare(model.parts, model.convexCells)(model.parts, model.parts, false);
    const first: IAutoMoviePhysicalShape[] = reader();
    const second: IAutoMoviePhysicalShape[] = reader();
    assert.deepEqual(
      first.map((shape: IAutoMoviePhysicalShape): string => `${shape.id}:${shape.kind}`),
      ["cell:hull", "stub:hull"],
    );
    // The cube has six faces; the short rod has two twelve-point rims and twelve sides.
    for (const [index, faces, vertices] of [
      [0, 6, 8],
      [1, 14, 24],
    ] as const) {
      const a: IAutoMoviePhysicalShape = first[index]!;
      const b: IAutoMoviePhysicalShape = second[index]!;
      assert.ok(a.kind === "hull" && b.kind === "hull");
      assert.equal(a.hull, b.hull);
      assert.notEqual(a.points, b.points);
      assert.deepEqual(a.hull, AutoMovieEnginePhysicalHullFaces.build(a.points));
      assert.equal(a.hull!.faces.length, faces);
      assert.equal(a.hull!.vertices.length, vertices);
    }
  });

  test("maps each primitive to its collider at the part's dimensions", (): void => {
    assert.deepEqual(
      read([
        primitive("box", { type: "box", width: 0.2, height: 0.4, depth: 0.6 }),
        primitive("ball", { type: "sphere", radius: 0.3 }),
        primitive("pill", { type: "capsule", radius: 0.1, height: 0.6 }),
        primitive("pole", { type: "cylinder", radius: 0.1, height: 0.4 }),
        primitive("floor", { type: "plane", width: 1, depth: 1 }),
      ] as IAutoMovieModelPart[]).map((shape: IAutoMoviePhysicalShape) => {
        const { transform, material, ...rest } = shape;
        return rest;
      }),
      [
        { id: "box", kind: "box", halfExtents: { x: 0.1, y: 0.2, z: 0.3 } },
        { id: "ball", kind: "sphere", radius: 0.3 },
        { id: "pill", kind: "capsule", radius: 0.1, halfLength: 0.3 },
        // A cylinder at least four radii long reads as a capsule within its caps.
        { id: "pole", kind: "capsule", radius: 0.1, halfLength: 0.1 },
      ],
    );
  });

  test("reads a posed replacement at its own geometry", (): void => {
    const rest: IAutoMovieModelPart[] = [
      primitive("box", { type: "box", width: 0.2, height: 0.2, depth: 0.2 }),
    ];
    const posed: IAutoMovieModelPart[] = [
      primitive("box", { type: "box", width: 1, height: 0.2, depth: 0.2 }),
    ];
    const [shape] = prepare(rest)(posed, posed, false)();
    assert.ok(shape?.kind === "box");
    assert.deepEqual(shape.halfExtents, { x: 0.5, y: 0.1, z: 0.1 });
  });

  test("refuses a convex cell whose part geometry changed, when read", (): void => {
    const model: AutoMovieArchetype<never, never> = cubeAndRod();
    const parts: IAutoMovieModelPart[] = model.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart =>
        part.id === "cell" ? { ...part, geometry: { ...part.geometry } } : part,
    );
    const reader = prepare(parts, model.convexCells)(parts, parts, false);
    assert.throws(reader, /Convex cell cell no longer matches its visible geometry/);
  });
});
