import type {
  IAutoMovieGeometry,
  IAutoMovieModelPart,
  IAutoMoviePrimitiveShape,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareQuadrupedRestFloor } from "./prepareQuadrupedRestFloor";

const HALF: number = Math.SQRT1_2;
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
// Quarter turns about Z and X, and a half turn about X.
const ABOUT_Z: IAutoMovieQuaternion = { x: 0, y: 0, z: HALF, w: HALF };
const ABOUT_X: IAutoMovieQuaternion = { x: HALF, y: 0, z: 0, w: HALF };
const FLIPPED: IAutoMovieQuaternion = { x: 1, y: 0, z: 0, w: 0 };

function solid(id: string, geometry: IAutoMovieGeometry): IAutoMovieModelPart {
  return { id, name: null, geometry, material: null, attachedBone: null, transform: null };
}

function part(shape: IAutoMoviePrimitiveShape): IAutoMovieModelPart {
  return solid("solid", { type: "primitive", shape });
}

function at(y: number, rotation: IAutoMovieQuaternion = IDENTITY): IAutoMovieTransform {
  return { translation: { x: 0.3, y, z: -0.2 }, rotation, scale: { x: 1, y: 1, z: 1 } };
}

function near(actual: number, expected: number): boolean {
  return Math.abs(actual - expected) <= 1e-12;
}

describe("prepareQuadrupedRestFloor", (): void => {
  test("reads a sphere's, a capsule's and a box's lowest surface", (): void => {
    assert.ok(near(prepareQuadrupedRestFloor(part({ type: "sphere", radius: 0.3 }))(at(1)), 0.7));
    // A capsule's height excludes its caps.
    const capsule = prepareQuadrupedRestFloor(part({ type: "capsule", radius: 0.1, height: 0.5 }));
    assert.ok(near(capsule(at(1)), 0.65));
    assert.ok(near(capsule(at(1, ABOUT_X)), 0.9));
    // A box turned onto its side rests on its half-width.
    const box = prepareQuadrupedRestFloor(part({ type: "box", width: 0.4, height: 0.2, depth: 0.6 }));
    assert.ok(near(box(at(1)), 0.9));
    assert.ok(near(box(at(1, ABOUT_Z)), 0.8));
  });

  test("reads a cylinder's flat end upright and its side lying down", (): void => {
    const cylinder = prepareQuadrupedRestFloor(part({ type: "cylinder", radius: 0.1, height: 0.5 }));
    assert.ok(near(cylinder(at(1)), 0.75));
    assert.ok(near(cylinder(at(1, ABOUT_X)), 0.9));
  });

  test("reads a cone's apex, its base or its rim by how it is turned", (): void => {
    // The base lies on +Y and the apex on -Y.
    const cone = prepareQuadrupedRestFloor(part({ type: "cone", radius: 0.1, height: 0.5 }));
    assert.ok(near(cone(at(1)), 0.75));
    assert.ok(near(cone(at(1, FLIPPED)), 0.75));
    assert.ok(near(cone(at(1, ABOUT_X)), 0.9));
  });

  test("reads a convex cell's lowest corner", (): void => {
    const cube: IAutoMovieVector3[] = [-1, 1].flatMap((x: number) =>
      [-1, 1].flatMap((y: number) => [-1, 1].map((z: number) => ({ x: x / 4, y: y / 4, z: z / 4 }))),
    );
    const cell: AutoMovieArchetypeConvexCell.ICell = AutoMovieArchetypeConvexCell.of(cube);
    const rock: IAutoMovieModelPart = solid("rock", cell.geometry);
    const lowest = prepareQuadrupedRestFloor(rock, new Map([["rock", cell]]));
    assert.ok(near(lowest(at(1)), 0.75));
    // Turned a quarter about Z it still rests on a face; an eighth puts an edge down.
    const eighth: IAutoMovieQuaternion = { x: 0, y: 0, z: Math.sin(Math.PI / 8), w: Math.cos(Math.PI / 8) };
    assert.ok(near(lowest(at(1, eighth)), 1 - 0.25 * Math.SQRT2));
  });

  test("gives a drawing plane no floor", (): void => {
    const plane = prepareQuadrupedRestFloor(part({ type: "plane", width: 1, depth: 1 }));
    assert.equal(plane(at(1)), Infinity);
  });

  test("refuses unregistered or degenerate solids and non-rigid transforms", (): void => {
    const cube = AutoMovieArchetypeConvexCell.of([
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ]);
    assert.throws(
      () => prepareQuadrupedRestFloor(solid("rock", cube.geometry)),
      /matching convex material/,
    );
    assert.throws(() => prepareQuadrupedRestFloor(part({ type: "sphere", radius: 0 })), /positive dimensions/);
    const sphere = prepareQuadrupedRestFloor(part({ type: "sphere", radius: 0.3 }));
    assert.throws(() => sphere(null), /transformed rigid geometry/);
    assert.throws(() => sphere({ ...at(1), scale: { x: 1, y: 2, z: 1 } }), /rigid part/);
    assert.throws(() => sphere(at(1, { x: 0, y: 0, z: 0, w: 1.001 })), /unit rotation/);
  });
});
