import { nclose, throwsError } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanContourSleeveMesh } from "./IHumanContourSleeveMesh";
import type { IHumanContourSleeveRing } from "./IHumanContourSleeveRing";
import { buildHumanContourSleeve } from "./buildHumanContourSleeve";

/** Build a circular contour ring in the XZ plane at height `yMm`. */
function circularRing(
  yMm: number,
  radiusMm: number,
  count: number,
  reversed: boolean = false,
): IHumanContourSleeveRing {
  const points: AutoMovieVector3Tuple[] = Array.from(
    { length: count },
    (_: unknown, k: number): AutoMovieVector3Tuple => {
      const idx: number = reversed ? count - 1 - k : k;
      const theta: number = (2 * Math.PI * idx) / count;
      return [radiusMm * Math.cos(theta), yMm, radiusMm * Math.sin(theta)];
    },
  );
  return {
    points,
    normal: [0, 1, 0],
  };
}

describe("buildHumanContourSleeve", () => {
  test("tessellates a closed cylinder sleeve with exact vertex/triangle counts and normalizes reversed intermediate rings", () => {
    const n: number = 12;
    const proximal: IHumanContourSleeveRing = circularRing(
      0,
      20,
      n,
    );
    const middleReversed: IHumanContourSleeveRing = circularRing(
      25,
      18,
      n,
      true,
    );
    const distal: IHumanContourSleeveRing = circularRing(
      50,
      16,
      n,
    );

    const mesh: IHumanContourSleeveMesh = buildHumanContourSleeve(
      proximal,
      [middleReversed],
      distal,
      { unitScale: 0.001, zSign: -1 },
    );

    // 3 rings of n vertices, 2 strips of 2*n triangles each.
    assert.strictEqual(mesh.positions.length, 3 * n * 3);
    assert.strictEqual(mesh.indices.length, 2 * 2 * n * 3);

    // Every input vertex coordinate is preserved verbatim in mm.
    for (let k: number = 0; k < n; ++k) {
      assert.ok(nclose(mesh.positions[3 * k]!, proximal.points[k]![0], 1e-12));
      assert.ok(
        nclose(mesh.positions[3 * k + 1]!, proximal.points[k]![1], 1e-12),
      );
      assert.ok(
        nclose(mesh.positions[3 * k + 2]!, proximal.points[k]![2], 1e-12),
      );
    }

    // All triangle indices lie strictly within [0, 3n - 1] with non-degenerate faces.
    for (let i: number = 0; i < mesh.indices.length; i += 3) {
      const [a, b, c]: [number, number, number] = [
        mesh.indices[i]!,
        mesh.indices[i + 1]!,
        mesh.indices[i + 2]!,
      ];
      assert.ok(a >= 0 && a < 3 * n);
      assert.ok(b >= 0 && b < 3 * n);
      assert.ok(c >= 0 && c < 3 * n);
      assert.ok(a !== b && b !== c && c !== a);
    }
  });

  test("refuses non-positive unitScale, degenerate distal rings, or rings with fewer than 3 vertices", () => {
    const valid: IHumanContourSleeveRing = circularRing(0, 20, 8);
    const distal: IHumanContourSleeveRing = circularRing(
      30,
      18,
      8,
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanContourSleeve(valid, [], distal, {
            unitScale: 0,
            zSign: -1,
          }),
        "unitScale",
      ),
    );
    assert.ok(
      throwsError(
        () =>
          buildHumanContourSleeve(
            { points: [[0, 0, 0], [1, 0, 0]], normal: [0, 1, 0] },
            [],
            distal,
            { unitScale: 0.001, zSign: 1 },
          ),
        "at least 3 vertices",
      ),
    );
    // Collinear distal ring => zero Newell normal => refused.
    const collinearDistal: IHumanContourSleeveRing = {
      points: [
        [0, 30, 0],
        [10, 30, 0],
        [20, 30, 0],
        [30, 30, 0],
      ],
      normal: [0, 1, 0],
    };
    assert.ok(
      throwsError(
        () =>
          buildHumanContourSleeve(valid, [], collinearDistal, {
            unitScale: 0.001,
            zSign: 1,
          }),
        "Newell orientation",
      ),
    );
  });
});
