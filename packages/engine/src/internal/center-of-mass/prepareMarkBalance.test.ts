import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMarkBalance } from "./prepareMarkBalance";
import type { IAutoMovieVector3 } from "@automovie/interface";

const SQUARE = [
  { x: 0, y: 0, z: 0 },
  { x: 1, y: 0, z: 0 },
  { x: 1, y: 0, z: 1 },
  { x: 0, y: 0, z: 1 },
];

describe("prepareMarkBalance", (): void => {
  const mark = prepareMarkBalance("actor");

  test("marks a centre over the support as balanced, outlining the hull", (): void => {
    const [com, support] = mark({ x: 0.5, y: 1, z: 0.5 }, SQUARE);
    assert.equal(com!.path, "actor/com");
    assert.equal(com!.flagged, false);
    assert.deepEqual(com!.shape, { type: "points", points: [0.5, 1, 0.5] });
    assert.equal(support!.path, "actor/support");
    assert.equal(support!.shape.type, "polyline");
    assert.equal((support!.shape as { points: number[] }).points.length, 12);
  });

  test("flags a centre outside the support", (): void => {
    assert.equal(mark({ x: 2, y: 1, z: 0.5 }, SQUARE)[0]!.flagged, true);
  });

  test("draws one support point as a point and two as a segment", (): void => {
    assert.equal(mark({ x: 0, y: 1, z: 0 }, [{ x: 0, y: 0, z: 0 }])[1]!.shape.type, "points");
    assert.equal(mark({ x: 0.5, y: 1, z: 0 }, SQUARE.slice(0, 2))[1]!.shape.type, "segments");
  });

  test("refuses an empty support", (): void => {
    assert.throws((): unknown => mark({ x: 0, y: 1, z: 0 }, []), /no support point/);
  });
});


const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

describe("centre of mass and balance", () => {

  test("draws the support hull and flags a centre outside it", () => {
    const mark = prepareMarkBalance("actor");
    const support: IAutoMovieVector3[] = [
      ORIGIN,
      { x: 2, y: 0, z: 0 },
      { x: 0, y: 0, z: 2 },
      { x: 0.25, y: 0, z: 0.25 },
    ];
    const [point, boundary] = mark({ x: 0.5, y: 1, z: 0.5 }, support);
    assert.deepEqual(
      [point?.path, point?.kind, point?.color, point?.flagged],
      ["actor/com", "com", 0x6b8e23, false],
    );
    assert.equal(boundary?.path, "actor/support");
    assert.equal(boundary?.shape.type, "polyline");
    assert.equal(boundary.shape.closed, true);
    assert.equal(boundary.shape.points.length, 9);
    assert.equal(mark({ x: 2, y: 1, z: 2 }, support)[0]?.flagged, true);
    assert.equal(mark(ORIGIN, support.slice(0, 1))[1]?.shape.type, "points");
    assert.equal(mark(ORIGIN, support.slice(0, 2))[1]?.shape.type, "segments");
    assert.throws(() => mark(ORIGIN, []), /no support point/);
  });
});
