import type {
  IAutoMovieGeometry,
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { QuadrupedObstacleShape } from "./QuadrupedObstacleShape";

function solid(id: string, geometry: IAutoMovieGeometry): IAutoMovieModelPart {
  return { id, name: null, geometry, material: null, attachedBone: null, transform: null };
}

function part(shape: IAutoMoviePrimitiveShape): IAutoMovieModelPart {
  return solid("obstacle", { type: "primitive", shape });
}

const CUBE: IAutoMovieVector3[] = [-1, 1].flatMap((x: number) =>
  [-1, 1].flatMap((y: number) => [-1, 1].map((z: number) => ({ x: x / 4, y: y / 4, z: z / 4 }))),
);

describe("QuadrupedObstacleShape", (): void => {
  test("bounds a box, a sphere and a capsule by themselves at the part's own origin", (): void => {
    const box = QuadrupedObstacleShape(part({ type: "box", width: 0.4, height: 0.2, depth: 0.6 }));
    assert.ok(box.kind === "box");
    assert.deepEqual(box.halfExtents, { x: 0.2, y: 0.1, z: 0.3 });
    assert.deepEqual(box.transform, {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    const sphere = QuadrupedObstacleShape(part({ type: "sphere", radius: 0.3 }));
    assert.ok(sphere.kind === "sphere" && sphere.radius === 0.3);
    // A capsule's height is its cylindrical length between the caps.
    const capsule = QuadrupedObstacleShape(part({ type: "capsule", radius: 0.1, height: 0.5 }));
    assert.ok(capsule.kind === "capsule" && capsule.radius === 0.1 && capsule.halfLength === 0.25);
  });

  test("contains a cylinder and a cone in the capsule of their radius and height", (): void => {
    for (const type of ["cylinder", "cone"] as const) {
      const shape = QuadrupedObstacleShape(part({ type, radius: 0.1, height: 0.5 }));
      assert.ok(shape.kind === "capsule", type);
      // The capsule reaches 0.35 m up and down, past the solid's 0.25 m, and
      // its 0.1 m radius covers the solid's widest section.
      assert.equal(shape.radius, 0.1);
      assert.equal(shape.halfLength, 0.25);
    }
  });

  test("bounds a mesh part by its own convex cell's points, copied", (): void => {
    const cell: AutoMovieArchetypeConvexCell.ICell = AutoMovieArchetypeConvexCell.of(CUBE);
    const rock: IAutoMovieModelPart = solid("rock", cell.geometry);
    const shape = QuadrupedObstacleShape(rock, new Map([["rock", cell]]));
    assert.ok(shape.kind === "hull");
    assert.deepEqual(shape.points, cell.points);
    assert.notEqual(shape.points[0], cell.points[0]);
  });

  test("refuses a plane, and a mesh without its own matching cell", (): void => {
    assert.throws(
      () => QuadrupedObstacleShape(part({ type: "plane", width: 1, depth: 1 })),
      /physical part/,
    );
    const cell: AutoMovieArchetypeConvexCell.ICell = AutoMovieArchetypeConvexCell.of(CUBE);
    const rock: IAutoMovieModelPart = solid("rock", cell.geometry);
    assert.throws(() => QuadrupedObstacleShape(rock), /matching convex material/);
    const other: AutoMovieArchetypeConvexCell.ICell = AutoMovieArchetypeConvexCell.of(CUBE);
    assert.throws(() => QuadrupedObstacleShape(rock, new Map([["rock", other]])), /matching convex material/);
  });
});
