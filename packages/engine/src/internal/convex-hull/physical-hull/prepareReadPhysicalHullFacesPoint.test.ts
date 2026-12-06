import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { prepareReadPhysicalHullFacesPoint } from "./prepareReadPhysicalHullFacesPoint";

describe("prepareReadPhysicalHullFacesPoint", () => {
  const hull = buildPhysicalHullFaces(
    [0, 1].flatMap((x: number) =>
      [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
    ),
  );
  const near = (actual: number, expected: number) =>
    assert.ok(Math.abs(actual - expected) < 1e-12);

  test("reads a signed distance: negative inside, Euclidean outside", () => {
    const distance = prepareReadPhysicalHullFacesPoint(hull, false);
    near(distance({ x: 0.5, y: 0.5, z: 0.5 }), -0.5);
    near(distance({ x: 0.5, y: 0.5, z: 0.9 }), -0.1);
    near(distance({ x: 2, y: 0.5, z: 0.5 }), 1);
    // Beyond the edge x = y = 1 the nearest point is on that edge.
    near(distance({ x: 2, y: 2, z: 0.5 }), Math.SQRT2);
    near(distance({ x: 2, y: 2, z: 2 }), Math.sqrt(3));
  });

  test("reports the nearest surface point and the outward normal", () => {
    const read = prepareReadPhysicalHullFacesPoint(hull, true);
    const outside = read({ x: 3, y: 0.5, z: 0.25 });
    near(outside.distance, 2);
    near(outside.point.x, 1);
    near(outside.point.y, 0.5);
    near(outside.point.z, 0.25);
    near(outside.normal.x, 1);
    near(outside.normal.y, 0);
    near(outside.normal.z, 0);
    const inside = read({ x: 0.5, y: 0.5, z: 0.9 });
    near(inside.distance, -0.1);
    near(inside.point.z, 1);
    near(inside.normal.z, 1);
  });
});
