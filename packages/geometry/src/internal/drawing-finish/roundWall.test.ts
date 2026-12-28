import type {
  IAutoMovieModelShapeDome,
  IAutoMovieModelShapeLoft,
  IAutoMovieModelShapeTube,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { IRoundWall } from "./IRoundWall";
import { measureRoundWallThickness } from "./measureRoundWallThickness";
import { roundRadiiAt } from "./roundRadiiAt";
import { roundWall } from "./roundWall";

describe("roundWall", (): void => {
  test("builds symmetric dome walls matching closed-form ellipsoid coordinates across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const dome: IAutoMovieModelShapeDome = {
        type: "dome",
        radii: { x: 0.1 * scale, y: 0.12 * scale, z: 0.15 * scale },
        wall: 0.01 * scale,
        latitude: { from: -15, to: 80 },
      };
      const wall = roundWall(dome);
      assert.ok(wall !== undefined);
      const count: number = wall.outer.length;
      assert.equal(count % 2, 1);
      const quarter: number = (count - 1) / 2;

      // Poles and equator are exact.
      assert.deepEqual(wall.outer[0], { y: -dome.radii.y, x: 0, z: 0 });
      assert.deepEqual(wall.outer[quarter], {
        y: 0,
        x: dome.radii.x,
        z: dome.radii.z,
      });
      assert.deepEqual(wall.outer[count - 1], { y: dome.radii.y, x: 0, z: 0 });

      // Exact equator reflection symmetry and closed-form ellipsoid law.
      for (let j: number = 1; j < quarter; ++j) {
        const south = wall.outer[quarter - j]!;
        const north = wall.outer[quarter + j]!;
        assert.ok(Object.is(north.y, -south.y));
        assert.ok(Object.is(north.x, south.x));
        assert.ok(Object.is(north.z, south.z));

        const angle: number = (j / quarter) * (Math.PI / 2);
        const expectedY: number = dome.radii.y * sinBinary64(angle);
        const expectedX: number = dome.radii.x * cosBinary64(angle);
        const expectedZ: number = dome.radii.z * cosBinary64(angle);
        assert.ok(Object.is(north.y, expectedY));
        assert.ok(Object.is(north.x, expectedX));
        assert.ok(Object.is(north.z, expectedZ));
      }

      // Inner shell scales by `1 - wall / least`.
      const factor: number = 1 - dome.wall / dome.radii.x;
      assert.equal(wall.inner.length, count);
      assert.ok(Math.abs(wall.thickness - dome.wall) <= 1e-15 * scale);
      assert.ok(
        Math.abs(wall.inner[quarter]!.x - dome.radii.x * factor) <= 1e-14 * scale,
      );
    }

    // Solid dome (wall >= least radius) collapses inner bore to origin.
    const solid = roundWall({
      type: "dome",
      radii: { x: 0.1, y: 0.2, z: 0.15 },
      wall: 0.2,
      latitude: { from: 0, to: 90 },
    });
    assert.ok(solid !== undefined);
    assert.deepEqual(solid.inner, [{ y: 0, x: 0, z: 0 }]);
    assert.equal(solid.thickness, 0.1);
  });

  test("computes tube and loft wall thickness bit-for-bit equal to reference roundRadiiAt across mismatched and duplicate heights", (): void => {
    const loft: IAutoMovieModelShapeLoft = {
      type: "loft",
      closed: true,
      outer: [
        { y: 0, radius: { x: 0.2, z: 0.25 } },
        { y: 0.1, radius: { x: 0.18, z: 0.22 } },
        { y: 0.1, radius: { x: 0.24, z: 0.28 } },
        { y: 0.3, radius: { x: 0.15, z: 0.17 } },
      ],
      inner: [
        { y: -0.05, radius: { x: 0.12, z: 0.14 } },
        { y: 0.1, radius: { x: 0.13, z: 0.15 } },
        { y: 0.2, radius: { x: 0.11, z: 0.12 } },
        { y: 0.35, radius: { x: 0.12, z: 0.13 } },
      ],
    };
    const wall = roundWall(loft);
    assert.ok(wall !== undefined);
    const refThickness: number = Math.min(
      ...[...wall.outer, ...wall.inner].map(({ y }) => {
        const out = roundRadiiAt(wall.outer, y);
        const bore = roundRadiiAt(wall.inner, y);
        return Math.min(out.x - bore.x, out.z - bore.z);
      }),
    );
    assert.ok(Object.is(wall.thickness, refThickness));
    assert.deepEqual(wall.ends, [-0.05, 0.35]);
  });

  test("sweeps wall thickness in O(N) height reads rather than O(N log N) binary searches", (): void => {
    const makeTrackedRows = (
      count: number,
      offset: number,
      baseR: number,
      ampR: number,
      onRead: () => void,
    ): readonly IRoundWall.IRow[] =>
      Array.from({ length: count }, (_, i: number): IRoundWall.IRow => {
        const yVal: number = (i + offset) / count;
        const r: number = baseR + ampR * sinBinary64(i);
        return {
          get y(): number {
            onRead();
            return yVal;
          },
          x: r,
          z: r,
        };
      });

    const measureSweepReads = (count: number): { readonly reads: number; readonly thickness: number } => {
      let reads: number = 0;
      const bump = (): void => {
        ++reads;
      };
      const outer = makeTrackedRows(count, 0, 0.2, 0.05, bump);
      const inner = makeTrackedRows(count, 0.5, 0.1, 0.02, bump);
      const thickness: number = measureRoundWallThickness(outer, inner);
      return { reads, thickness };
    };

    const small = measureSweepReads(64);
    const large = measureSweepReads(256);
    assert.ok(small.thickness > 0 && large.thickness > 0);
    // Two-pointer sweep reads each row's `y` at most 6 times (O(N)); ratio stays ~4x.
    // Restoring O((N + M) log(N + M)) `roundRadiiAt` binary searches would exceed 14 * (2 * 256) reads.
    assert.ok(small.reads <= 6 * (2 * 64), `expected O(N) reads at N=64, got ${small.reads}`);
    assert.ok(large.reads <= 6 * (2 * 256), `expected O(N) reads at N=256, got ${large.reads}`);
    const ratio: number = large.reads / small.reads;
    assert.ok(ratio >= 3.8 && ratio <= 4.2, `expected linear ~4x ratio, got ${ratio} (${small.reads} -> ${large.reads})`);

    // Positive control: binary-search reference performs strictly more reads (>2x at N=256) and matches bit-for-bit.
    let refReads: number = 0;
    const refBump = (): void => {
      ++refReads;
    };
    const refOuter = makeTrackedRows(256, 0, 0.2, 0.05, refBump);
    const refInner = makeTrackedRows(256, 0.5, 0.1, 0.02, refBump);
    let refMin: number = Infinity;
    for (const row of [...refOuter, ...refInner]) {
      const h: number = row.y;
      const out = roundRadiiAt(refOuter, h);
      const bore = roundRadiiAt(refInner, h);
      const gap: number = Math.min(out.x - bore.x, out.z - bore.z);
      if (gap < refMin) refMin = gap;
    }
    assert.ok(Object.is(large.thickness, refMin));
    assert.ok(refReads > 2 * large.reads, `expected O(N log N) reference (${refReads}) > 2x linear sweep (${large.reads})`);

    // Positive control: changing a tube's minimum wall gap updates thickness accurately.
    const tubeA: IAutoMovieModelShapeTube = {
      type: "tube",
      stations: [
        { y: 0, outer: 0.2, inner: 0.15 },
        { y: 1, outer: 0.2, inner: 0.15 },
      ],
    };
    const tubeB: IAutoMovieModelShapeTube = {
      type: "tube",
      stations: [
        { y: 0, outer: 0.2, inner: 0.15 },
        { y: 0.5, outer: 0.2, inner: 0.18 },
        { y: 1, outer: 0.2, inner: 0.15 },
      ],
    };
    assert.ok(Math.abs(roundWall(tubeA)!.thickness - 0.05) <= 1e-15);
    assert.ok(Math.abs(roundWall(tubeB)!.thickness - 0.02) <= 1e-15);
  });
});
