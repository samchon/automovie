import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieEnvironmentPlanPoint,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometrySurfaceGroundOperations } from "../../index";

const rect = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
): readonly IAutoMovieEnvironmentPlanPoint[] => [
  { x: x0, z: z0 },
  { x: x1, z: z0 },
  { x: x1, z: z1 },
  { x: x0, z: z1 },
];

const makeGround = (
  surfaceId: string,
  boundary: readonly IAutoMovieEnvironmentPlanPoint[],
  rule: IAutoMovieEnvironmentGroundGeometry["rule"],
  holes: readonly (readonly IAutoMovieEnvironmentPlanPoint[])[] = [],
): IAutoMovieEnvironmentGroundGeometry => ({
  kind: "ground",
  spaceId: "stage",
  surfaceId,
  key: surfaceId,
  rule,
  boundary,
  holes,
});

describe("AutoMovieGeometrySurfaceGroundOperations.prepareGroundMembership", (): void => {
  test("classifies inside, boundary, hole, outside, and competing supports in declaration order", (): void => {
    const upper = makeGround(
      "deck",
      rect(0, 0, 10, 10),
      { kind: "plane", originHeight: 1, slopeX: 0.2, slopeZ: 0 },
      [rect(3, 3, 6, 6)],
    );
    const lower = makeGround(
      "pitFloor",
      rect(2, 2, 8, 8),
      { kind: "constant", value: 0 },
    );
    const prepared = AutoMovieGeometrySurfaceGroundOperations.prepareGroundMembership([upper, lower]);
    assert.equal(prepared.count, 2);

    // Inside upper alone (outside lower).
    const p1 = prepared.at(1, 1);
    assert.equal(p1.status, "inside");
    assert.equal(p1.index, 0);
    assert.equal(p1.surfaceId, "deck");
    assert.ok(Math.abs(p1.height - 1.2) < 1e-12);
    assert.equal(p1.onBoundary, false);
    assert.deepEqual(p1.competing, []);

    // Inside both upper and lower -> upper wins in declaration order, lower reported as competing.
    const p2 = prepared.at(2.5, 2.5);
    assert.equal(p2.status, "inside");
    assert.equal(p2.index, 0);
    assert.deepEqual(p2.competing, [1]);

    // Inside upper's hole, where lower provides support -> lower wins!
    const p3 = prepared.at(4.5, 4.5);
    assert.equal(p3.status, "inside");
    assert.equal(p3.index, 1);
    assert.equal(p3.surfaceId, "pitFloor");
    assert.equal(p3.height, 0);

    // Hole with no underlying support -> explicit hole status (not outside).
    const upperOnly = AutoMovieGeometrySurfaceGroundOperations.prepareGroundMembership([upper]);
    const pHole = upperOnly.at(4.5, 4.5);
    assert.equal(pHole.status, "hole");
    assert.equal(pHole.index, 0);

    // Outer boundary edge -> inside with onBoundary = true.
    const pEdge = upperOnly.at(0, 5);
    assert.equal(pEdge.status, "inside");
    assert.equal(pEdge.onBoundary, true);

    // Outside every ground.
    assert.deepEqual(prepared.at(20, 20), { status: "outside" });
  });

  test("projects rays onto planar grounds while checking holes, domain, ties, parallel incidence, and nonplanar overlap", (): void => {
    const upper = makeGround(
      "upper",
      rect(0, 0, 10, 10),
      { kind: "plane", originHeight: 2, slopeX: 0.5, slopeZ: 0 },
      [rect(3, 3, 6, 6)],
    );
    const lower = makeGround(
      "lower",
      rect(0, 0, 10, 10),
      { kind: "constant", value: 0 },
    );
    const prepared = AutoMovieGeometrySurfaceGroundOperations.prepareGroundMembership([upper, lower]);

    // Downward ray at (2, 10, 2): hits upper at y = 2 + 0.5 * 2 = 3 (lambda = 7), with lower competing below.
    const hitUpper = prepared.projectRay({ x: 2, y: 10, z: 2 }, { x: 0, y: -1, z: 0 }, 0, 20);
    assert.equal(hitUpper.status, "hit");
    assert.equal(hitUpper.index, 0);
    assert.ok(Math.abs(hitUpper.lambda - 7) < 1e-12);
    assert.ok(Math.abs(hitUpper.point.y - 3) < 1e-12);
    assert.deepEqual(hitUpper.competing, [1]);

    // Downward ray through upper's hole at (4.5, 10, 4.5): passes through hole and hits lower at y = 0 (lambda = 10).
    const hitLower = prepared.projectRay({ x: 4.5, y: 10, z: 4.5 }, { x: 0, y: -1, z: 0 }, 0, 20);
    assert.equal(hitLower.status, "hit");
    assert.equal(hitLower.index, 1);
    assert.ok(Math.abs(hitLower.lambda - 10) < 1e-12);

    // Ray domain [0, 5] stops before hitting either surface -> miss.
    assert.deepEqual(
      prepared.projectRay({ x: 2, y: 10, z: 2 }, { x: 0, y: -1, z: 0 }, 0, 5),
      { status: "miss" },
    );

    // Horizontal ray parallel to lower plane -> unresolved parallel.
    const par = prepared.projectRay({ x: 2, y: 5, z: 2 }, { x: 1, y: 0, z: 0 }, 0, 5);
    assert.equal(par.status, "unresolved");
    assert.equal(par.reason, "parallel");

    // Coplanar tie between two overlapping constant planes at y = 0 -> unresolved tie.
    const tied = AutoMovieGeometrySurfaceGroundOperations.prepareGroundMembership([
      makeGround("a", rect(0, 0, 10, 10), { kind: "constant", value: 0 }),
      makeGround("b", rect(0, 0, 10, 10), { kind: "constant", value: 0 }),
    ]);
    const tieRes = tied.projectRay({ x: 5, y: 2, z: 5 }, { x: 0, y: -1, z: 0 }, 0, 5);
    assert.equal(tieRes.status, "unresolved");
    assert.equal(tieRes.reason, "tie");
    assert.deepEqual(tieRes.candidates, [0, 1]);

    // Nonplanar compiled heightfield: `at()` samples true bilinear height/normal,
    // while overlapping `projectRay()` and `boundBox()` report `unresolved`/`nonplanar`
    // and distant planar grounds still resolve cleanly.
    const hillGround = makeGround("hill", rect(0, 0, 10, 10), {
      kind: "heightfield",
      originX: 0,
      originZ: 0,
      spacingX: 5,
      spacingZ: 5,
      columns: 3,
      rows: 3,
      samples: [0, 0.2, 0, 0.2, 0.5, 0.2, 0, 0.2, 0],
    });
    const distantFlat = makeGround("farDeck", rect(20, 0, 30, 10), {
      kind: "constant",
      value: 1,
    });
    const hilly = AutoMovieGeometrySurfaceGroundOperations.prepareGroundMembership([hillGround, distantFlat]);
    const peak = hilly.at(5, 5);
    assert.equal(peak.status, "inside");
    assert.ok(Math.abs(peak.height - 0.5) < 1e-12);
    const slopeMid = hilly.at(2.5, 2.5);
    assert.equal(slopeMid.status, "inside");
    assert.ok(Math.abs(slopeMid.height - 0.225) < 1e-12);
    assert.ok(slopeMid.normal !== null && slopeMid.normal.y > 0 && slopeMid.normal.y < 1);
    const nonplanarRes = hilly.projectRay({ x: 5, y: 5, z: 5 }, { x: 0, y: -1, z: 0 }, 0, 10);
    assert.equal(nonplanarRes.status, "unresolved");
    assert.equal(nonplanarRes.reason, "nonplanar");
    assert.deepEqual(nonplanarRes.candidates, [0]);
    const nonplanarBox = hilly.boundBox(2, 8, 2, 8);
    assert.equal(nonplanarBox.status, "unresolved");
    assert.equal(nonplanarBox.reason, "nonplanar");
    assert.deepEqual(nonplanarBox.candidates, [0]);
    const distantHit = hilly.projectRay({ x: 25, y: 5, z: 5 }, { x: 0, y: -1, z: 0 }, 0, 10);
    assert.equal(distantHit.status, "hit");
    assert.equal(distantHit.index, 1);
    assert.ok(Math.abs(distantHit.lambda - 4) < 1e-12);
  });

  test("certifies single hole-free planar box coverage, rejects concave intrusions/holes/multiple, and skips distant grounds at N/2N", (): void => {
    // L-shaped concave boundary with a notch at [5..10] x [5..10] and a hole at [1..2] x [1..2].
    const lShape: readonly IAutoMovieEnvironmentPlanPoint[] = [
      { x: 0, z: 0 },
      { x: 10, z: 0 },
      { x: 10, z: 5 },
      { x: 5, z: 5 },
      { x: 5, z: 10 },
      { x: 0, z: 10 },
    ];
    const ground = makeGround(
      "lFloor",
      lShape,
      { kind: "plane", originHeight: 0, slopeX: 0.1, slopeZ: 0.2 },
      [rect(1, 1, 2, 2)],
    );
    const single = AutoMovieGeometrySurfaceGroundOperations.prepareGroundMembership([ground]);

    // Strictly inside clear arm [6..9] x [1..4]: single_plane certified with outward height bounds.
    const okBox = single.boundBox(6, 9, 1, 4);
    assert.equal(okBox.status, "single_plane");
    // Min at (6,1) = 0.8, max at (9,4) = 1.7.
    assert.ok(okBox.minHeight <= 0.8 && okBox.minHeight > 0.8 - 1e-12);
    assert.ok(okBox.maxHeight >= 1.7 && okBox.maxHeight < 1.7 + 1e-12);

    // Overlapping hole [0.5..2.5] x [0.5..2.5] -> unresolved hole.
    const holeBox = single.boundBox(0.5, 2.5, 0.5, 2.5);
    assert.equal(holeBox.status, "unresolved");
    assert.equal(holeBox.reason, "hole");

    // Straddling concave notch [4..7] x [4..7] -> unresolved edge.
    const notchBox = single.boundBox(4, 7, 4, 7);
    assert.equal(notchBox.status, "unresolved");
    assert.equal(notchBox.reason, "edge");

    // Outside -> outside.
    assert.deepEqual(single.boundBox(20, 22, 20, 22), { status: "outside" });

    // Preparation reads boundary coordinates once; repeated queries do not re-read source boundaries at N vs 2N.
    for (const count of [8, 16]) {
      let sourceReads: number = 0;
      const grounds: IAutoMovieEnvironmentGroundGeometry[] = Array.from({ length: count }, (_, i) => {
        const baseX: number = i * 20;
        const pts = rect(baseX, 0, baseX + 10, 10).map((pt) =>
          new Proxy(pt, {
            get(target, prop): unknown {
              if (prop === "x" || prop === "z") ++sourceReads;
              return Reflect.get(target, prop, target);
            },
          }),
        );
        return makeGround(`g${i}`, pts, { kind: "constant", value: i });
      });
      const mem = AutoMovieGeometrySurfaceGroundOperations.prepareGroundMembership(grounds);
      const prepReads: number = sourceReads;
      assert.equal(prepReads, count * 8);
      sourceReads = 0;
      for (let q: number = 0; q < 50; ++q) {
        const res = mem.at(5, 5);
        assert.equal(res.status, "inside");
        assert.equal(res.index, 0);
      }
      assert.equal(sourceReads, 0);
    }
  });
});

test("one lazy height snapshot serves samples, bounds and vertical rays across edits", () => {
  let value = 1;
  let reads = 0;
  const ground = makeGround("deck", rect(0, 0, 4, 4), {
    kind: "constant", get value() { ++reads; return value; },
  });
  const prepare = () => AutoMovieGeometrySurfaceGroundOperations.prepareGroundMembership([ground]);
  const held = prepare();
  assert.equal(reads, 0);
  const check = (reader: ReturnType<typeof prepare>, height: number): void => {
    const point = reader.at(2, 2);
    assert.equal(point.status, "inside");
    assert.equal(point.height, height);
    assert.equal(point.normal?.y, 1);
    const plane = reader.boundBox(1, 3, 1, 3);
    assert.equal(plane.status, "single_plane");
    assert.ok(plane.minHeight <= height && plane.maxHeight >= height);
    const hit = reader.projectRay({ x: 2, y: 4, z: 2 }, { x: 0, y: -1, z: 0 }, 0, 5);
    assert.equal(hit.status, "hit");
    assert.equal(hit.lambda, 4 - height);
  };
  check(held, 1);
  value = 2;
  check(held, 1);
  assert.equal(reads, 1);
  const changed = prepare();
  check(changed, 2);
  value = 1;
  check(changed, 2);
  check(prepare(), 1);
  assert.equal(reads, 3);
});
