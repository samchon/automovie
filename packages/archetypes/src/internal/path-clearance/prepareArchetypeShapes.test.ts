import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCorePhysicalHullFaces } from "@automovie/core";
import type {
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { ofConvexCellArchetype } from "./ofConvexCellArchetype";
import { prepareArchetypeShapes } from "./prepareArchetypeShapes";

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
    name: null,
    geometry: { type: "primitive", shape },
    material: null,
    attachedBone: null,
    transform: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}

function read(parts: readonly IAutoMovieModelPart[]): IAutoMoviePhysicalShape[] {
  return prepareArchetypeShapes(parts)(parts, parts, false)();
}

describe("ArchetypeShapes.prepare", (): void => {
  test("editing a returned collider leaves later placements and hull points intact", (): void => {
    const model = cubeAndRod();
    const expected = structuredClone(model.shapes());
    for (const shape of model.shapes()) {
      assert.ok(shape.kind === "hull");
      shape.points[0]!.x = 42;
      shape.transform.position.y = 13;
      shape.transform.rotation.w = 0;
    }
    assert.deepEqual(model.shapes(), expected);
    assert.equal(model.parts[0]!.transform!.translation.y, 0.1);
  });

  test("builds each hull once and shares it across reads", (): void => {
    const model: AutoMovieArchetype<never, never> = cubeAndRod();
    const reader = prepareArchetypeShapes(model.parts, model.convexCells)(model.parts, model.parts, false);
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
    ] satisfies [number, number, number][]) {
      const a: IAutoMoviePhysicalShape = first[index]!;
      const b: IAutoMoviePhysicalShape = second[index]!;
      assert.ok(a.kind === "hull" && b.kind === "hull");
      assert.equal(a.hull, b.hull);
      assert.notEqual(a.points, b.points);
      assert.deepEqual(a.hull, AutoMovieCorePhysicalHullFaces.build(a.points));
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
      ]).map((shape: IAutoMoviePhysicalShape): object => {
        const { transform: _transform, material: _material, ...rest } = shape;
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
    const [shape] = prepareArchetypeShapes(rest)(posed, posed, false)();
    assert.ok(shape?.kind === "box");
    assert.deepEqual(shape.halfExtents, { x: 0.5, y: 0.1, z: 0.1 });
  });

  test("prepares only occupied geometries and isolates alternating poses", (): void => {
    const reads: number[] = [0, 0, 0, 0];
    const wheel = (index: number): IAutoMovieModelPart =>
      primitive(index === 0 ? "fixed" : "wheel", {
        type: "cylinder",
        get radius(): number {
          reads[index] = reads[index]! + 1;
          return 0.25 + index / 8;
        },
        height: 0.25,
      });
    let frames: number = 0;
    const fixed: IAutoMovieModelPart = {
      ...wheel(0),
      get transform(): IAutoMovieModelPart["transform"] {
        const angle: number = ++frames;
        return {
          translation: { x: angle, y: 0, z: 0 },
          rotation: { x: 0, y: 0, z: Math.sin(angle / 2), w: Math.cos(angle / 2) },
          scale: { x: 1, y: 1, z: 1 },
        };
      },
    };
    const rest: IAutoMovieModelPart[] = [fixed, wheel(1)];
    const moved: IAutoMovieModelPart[] = [fixed, wheel(2)];
    const other: IAutoMovieModelPart[] = [fixed, wheel(3)];
    const prepare: ReturnType<typeof prepareArchetypeShapes> = prepareArchetypeShapes(rest);
    const pose: ReturnType<typeof prepare> = prepare(moved, rest, false);
    const second: ReturnType<typeof prepare> = prepare(other, other, true);
    const base: ReturnType<typeof prepare> = prepare(rest, rest, false);
    assert.deepEqual(reads, [0, 0, 0, 0]);
    assert.equal(frames, 0);
    const first: IAutoMoviePhysicalShape[] = pose();
    assert.equal(frames, 1);
    assert.equal(first[0]!.transform.position.x, 1);
    assert.ok(Math.abs(first[0]!.transform.rotation.z - Math.sin(0.5)) < 1e-15);
    assert.ok(reads[0]! > 0 && reads[2]! > 0);
    assert.equal(reads[1], 0);
    assert.equal(reads[3], 0);
    const fixedReads: number = reads[0]!;
    const replacementReads: number = reads[2]!;
    const opposite: IAutoMoviePhysicalShape[] = second();
    const original: IAutoMoviePhysicalShape[] = base();
    assert.equal(reads[0], fixedReads);
    assert.equal(reads[2], replacementReads);
    const prepared: number[] = [...reads];
    for (const [readPose, expected] of [
      [second, opposite], [pose, first], [base, original], [pose, first],
    ] as const) {
      const actual: IAutoMoviePhysicalShape[] = readPose();
      assert.equal(actual[0]!.transform.position.x, frames);
      assert.ok(Math.abs(actual[0]!.transform.rotation.w - Math.cos(frames / 2)) < 1e-15);
      for (const [index, shape] of actual.entries()) {
        const previous: IAutoMoviePhysicalShape = expected[index]!;
        assert.ok(shape.kind === "hull" && previous.kind === "hull");
        assert.equal(shape.hull, previous.hull);
        assert.notEqual(shape.points[0], previous.points[0]);
      }
    }
    assert.deepEqual(reads, prepared);
    assert.equal(frames, 7);
    moved[1] = wheel(3);
    const edited: IAutoMoviePhysicalShape = pose()[1]!;
    assert.ok(edited.kind === "hull");
    // The first rim point is exactly at phase zero, with a binary radius.
    assert.equal(edited.points[0]!.x, 0.625);
    assert.ok(reads[3]! > prepared[3]!);
    const editedReads: number = reads[3]!;
    second();
    pose();
    moved[1] = rest[1]!;
    const restored: IAutoMoviePhysicalShape = pose()[1]!;
    assert.ok(restored.kind === "hull" && original[1]?.kind === "hull");
    assert.equal(restored.hull, original[1].hull);
    assert.deepEqual(reads, [...prepared.slice(0, 3), editedReads]);
  });

  test("places each instance of one shared cell at its own part's current frame", (): void => {
    const corners: IAutoMovieVector3[] = [];
    for (const x of [-0.2, 0.2])
      for (const y of [-1, 1])
        for (const z of [-0.1, 0.1]) corners.push({ x, y, z });
    const shared = ofConvexCellArchetype(corners);
    const model: AutoMovieArchetype<never, never> = new AutoMovieArchetypeBuilder<never, never>({
      name: "two panels",
      material: "steel",
      draw: new AutoMovieArchetypeDrawSession<never>("panels", {}, undefined),
    })
      .convex("moving", shared, { x: 1, y: 1, z: 0 })
      .convex("fixed", shared, { x: -2, y: 1, z: 0 })
      .build(4);
    // Only the moving panel turns a quarter about Y and moves.
    const turned: IAutoMovieModelPart[] = model.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart =>
        part.id === "moving"
          ? {
              ...part,
              transform: {
                translation: { x: 4, y: 2, z: -3 },
                rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
                scale: { x: 1, y: 1, z: 1 },
              },
            }
          : part,
    );
    const shapes: IAutoMoviePhysicalShape[] = prepareArchetypeShapes(model.parts, model.convexCells)(turned, turned, false)();
    assert.ok(model.parts.every((part: IAutoMovieModelPart): boolean => part.geometry === shared.geometry));
    assert.deepEqual(
      shapes.map((shape: IAutoMoviePhysicalShape): object => ({ id: shape.id, kind: shape.kind, at: shape.transform.position })),
      [
        { id: "moving", kind: "hull", at: { x: 4, y: 2, z: -3 } },
        { id: "fixed", kind: "hull", at: { x: -2, y: 1, z: 0 } },
      ],
    );
    assert.deepEqual(shapes[0]!.transform.rotation, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 });
    assert.deepEqual(shapes[1]!.transform.rotation, { x: 0, y: 0, z: 0, w: 1 });
  });

  test("refuses a convex cell whose part geometry changed, when read", (): void => {
    const model: AutoMovieArchetype<never, never> = cubeAndRod();
    const parts: IAutoMovieModelPart[] = model.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart =>
        part.id === "cell" ? { ...part, geometry: { ...part.geometry } } : part,
    );
    const reader = prepareArchetypeShapes(parts, model.convexCells)(parts, parts, false);
    assert.throws(reader, /Convex cell cell no longer matches its visible geometry/);
  });

  test("reuses each admitted convex cell's precomputed hull across rest and reposed reads", (): void => {
    const model: AutoMovieArchetype<never, never> = cubeAndRod();
    const cell = model.convexCells.get("cell");
    assert.ok(cell !== undefined && cell.hull !== undefined);
    const restShape = model.shapes().find((shape): boolean => shape.id === "cell");
    assert.ok(restShape !== undefined && restShape.kind === "hull");
    assert.equal(restShape.hull, cell.hull);
    const movedParts: IAutoMovieModelPart[] = model.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart =>
        part.id === "cell" && part.transform !== null
          ? {
              ...part,
              transform: {
                ...part.transform,
                translation: { x: 1, y: 0.2, z: -0.5 },
              },
            }
          : part,
    );
    const reposed = model.reposed(movedParts);
    const movedShape = reposed.shapes().find((shape): boolean => shape.id === "cell");
    assert.ok(movedShape !== undefined && movedShape.kind === "hull");
    assert.equal(movedShape.hull, cell.hull);
    assert.deepEqual(movedShape.transform.position, { x: 1, y: 0.2, z: -0.5 });
  });
});
