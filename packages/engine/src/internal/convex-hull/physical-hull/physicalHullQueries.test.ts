import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";
import { buildPhysicalHullFaces } from "./buildPhysicalHullFaces";
import { mirrorPhysicalHullFaces } from "./mirrorPhysicalHullFaces";
import { mirrorPhysicalHullPoints } from "./mirrorPhysicalHullPoints";
import { prepareDeepestHullSegment } from "./prepareDeepestHullSegment";
import { prepareReadPhysicalHullFacesPoint } from "./prepareReadPhysicalHullFacesPoint";
import { prepareSolveHullSegment } from "./prepareSolveHullSegment";

describe("physical convex hull faces", () => {
  it("groups coplanar faces and stores each directed loop in order", () => {
    const hull: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(POINTS);
    assert.equal(hull.faces.length, 6);
    assert.equal(hull.vertices.length, 8);
    assert.deepEqual(hull.centre, { x: 0, y: 0, z: 0 });
    assert.deepEqual(hull.flat?.starts, [0, 4, 8, 12, 16, 20, 24]);
    assert.equal(hull.flat?.edges.length, 24 * 11);

    const mirrored: IAutoMoviePhysicalHullFaces.IHull = mirrorPhysicalHullFaces(
      mirrorPhysicalHullPoints(POINTS),
      hull,
    );
    assert.deepEqual(mirrored.faces.map(({ offset }) => offset), hull.faces.map(({ offset }) => offset));
    for (const [index, source] of hull.faces.entries()) {
      const reflected = mirrored.faces[index]!;
      assert.equal(reflected.normal.x, -source.normal.x);
      assert.equal(reflected.normal.y, source.normal.y);
      assert.equal(reflected.normal.z, source.normal.z);
      assert.equal(reflected.loop.length, source.loop.length);
    }
  });
});

describe("physical convex hull signed queries", () => {
  it("finds the unique deepest point of a crossing and refuses a disjoint envelope", () => {
    const hull: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(POINTS);
    const deepest = prepareDeepestHullSegment(hull.faces);
    const segment = prepareSolveHullSegment(hull);
    const point = prepareReadPhysicalHullFacesPoint(hull, false);
    const low: IAutoMovieVector3 = { x: 0, y: 0, z: -1 };
    const high: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
    assert.equal(deepest(low, high), 0.5);
    assert.equal(segment(low, high), 0.5);
    assert.equal(point({ x: 0, y: 0, z: 0 }), -0.25);
    assert.equal(
      deepest({ x: 1.5, y: 0.5, z: -1 }, { x: 1.5, y: 0.5, z: 1 }),
      null,
    );
    assert.equal(point({ x: 1.5, y: 0.5, z: 0 }), 0.5);
  });

  it("refuses a segment query on a hull without volume", () => {
    const flat: IAutoMoviePhysicalHullFaces.IHull = buildPhysicalHullFaces(
      POINTS.filter(({ z }) => z < 0),
    );
    const segment = prepareSolveHullSegment(flat);
    assert.throws(() => segment(POINTS[0]!, POINTS[1]!), {
      message: "A hull must span a volume",
    });
  });
});

const POINTS: IAutoMovieVector3[] = [-1, 1].flatMap((x) =>
  [-0.5, 0.5].flatMap((y) => [-0.25, 0.25].map((z) => ({ x, y, z }))),
);
