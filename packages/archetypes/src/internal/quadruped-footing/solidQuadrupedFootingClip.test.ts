import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieGeometry,
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { solidQuadrupedFootingClip } from "./solidQuadrupedFootingClip";

function solid(id: string, geometry: IAutoMovieGeometry): IAutoMovieModelPart {
  return { id, name: null, geometry, material: null, attachedBone: null, transform: null };
}

function part(shape: IAutoMoviePrimitiveShape): IAutoMovieModelPart {
  return solid("solid", { type: "primitive", shape });
}

const CUBE: IAutoMovieVector3[] = [-1, 1].flatMap((x: number) =>
  [-1, 1].flatMap((y: number) => [-1, 1].map((z: number) => ({ x: x / 4, y: y / 4, z: z / 4 }))),
);

describe("solidQuadrupedFootingClip", (): void => {
  test("keeps a box, a sphere and a capsule as themselves", (): void => {
    const box = solidQuadrupedFootingClip(part({ type: "box", width: 0.4, height: 0.2, depth: 0.6 }), undefined);
    assert.ok(box?.kind === "box");
    assert.deepEqual(box.halfExtents, { x: 0.2, y: 0.1, z: 0.3 });
    const sphere = solidQuadrupedFootingClip(part({ type: "sphere", radius: 0.3 }), undefined);
    assert.ok(sphere?.kind === "sphere" && sphere.radius === 0.3);
    const capsule = solidQuadrupedFootingClip(part({ type: "capsule", radius: 0.1, height: 0.5 }), undefined);
    assert.ok(capsule?.kind === "capsule" && capsule.halfLength === 0.25);
  });

  test("keeps a cylinder's and a cone's flat ends rather than rounding them", (): void => {
    for (const type of ["cylinder", "cone"] as const) {
      const clipped = solidQuadrupedFootingClip(part({ type, radius: 0.1, height: 0.5 }), undefined);
      assert.ok(clipped?.kind === type, type);
      assert.ok("height" in clipped && clipped.height === 0.5 && clipped.radius === 0.1, type);
    }
  });

  test("clips a mesh part by its own convex cell, with its faces", (): void => {
    const cell: AutoMovieArchetypeConvexCell.ICell = AutoMovieArchetypeConvexCell.of(CUBE);
    const rock: IAutoMovieModelPart = solid("rock", cell.geometry);
    let reads: number = 0;
    const observed: AutoMovieArchetypeConvexCell.ICell = {
      ...cell,
      get hull(): AutoMovieArchetypeConvexCell.ICell["hull"] {
        ++reads;
        return cell.hull;
      },
    };
    const clipped: ReturnType<typeof solidQuadrupedFootingClip> =
      solidQuadrupedFootingClip(rock, new Map([["rock", observed]]));
    assert.ok(clipped?.kind === "hull");
    assert.deepEqual(clipped.points, cell.points);
    assert.ok(clipped.hull !== undefined);
    assert.equal(reads, 1);
    assert.equal(clipped.hull, cell.hull);
    assert.equal(clipped.hull.faces.length, 6);
    // Every axis face of the centred cube lies exactly 1/4 m from the mean.
    assert.equal(clipped.hull.depth, 0.25);
    clipped.points[0]!.x = 42;
    assert.equal(cell.points[0]!.x, -0.25);
    assert.equal(clipped.hull.vertices[0]!.x, -0.25);
  });

  test("gives no solid for a plane and refuses a mesh without its matching cell", (): void => {
    assert.equal(
      solidQuadrupedFootingClip(part({ type: "plane", width: 1, depth: 1 }), undefined),
      undefined,
    );
    const cell: AutoMovieArchetypeConvexCell.ICell = AutoMovieArchetypeConvexCell.of(CUBE);
    const rock: IAutoMovieModelPart = solid("rock", cell.geometry);
    assert.throws(() => solidQuadrupedFootingClip(rock, undefined), /matching convex cell/);
  });
});
