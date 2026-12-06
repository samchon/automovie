import type {
  IAutoMoviePhysicalShapeHull,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { readPhysicalShapeHull } from "./readPhysicalShapeHull";

it("keeps authored hull data by identity and builds unprepared point sets", () => {
  const points: IAutoMovieVector3[] = [
    { x: 0, y: 0, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];
  const shape: IAutoMoviePhysicalShapeHull = {
    id: "tetrahedron",
    kind: "hull",
    material: "solid",
    points,
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  const computed = readPhysicalShapeHull(shape);
  assert.equal(computed.faces.length, 4);
  assert.deepEqual(computed.vertices, points);
  assert.equal(shape.hull, undefined);

  const prepared: IAutoMoviePhysicalShapeHull = {
    ...shape,
    hull: computed,
    get points(): never {
      throw new Error("A prepared hull must not read its point source");
    },
  };
  assert.equal(readPhysicalShapeHull(prepared), computed);
});
