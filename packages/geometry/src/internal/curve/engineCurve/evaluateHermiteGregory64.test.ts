import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieEvaluateHermiteGregory64 } from "@automovie/interface";

import { evaluateHermiteGregory64 } from "./evaluateHermiteGregory64";

type Jet = IAutoMovieEvaluateHermiteGregory64.IBoundaryJet;

// The boundary jets of P(u, v) = (u, v, u v) in the order bottom, right, top,
// left; each cross derivative follows increasing u or v.
const saddle: IAutoMovieEvaluateHermiteGregory64.Boundary[] = [
  (u: number): Jet => ({ point: [u, 0, 0], tangent: [1, 0, 0], cross: [0, 1, u], crossTangent: [0, 0, 1] }),
  (v: number): Jet => ({ point: [1, v, v], tangent: [0, 1, 1], cross: [1, 0, v], crossTangent: [0, 0, 1] }),
  (u: number): Jet => ({ point: [u, 1, u], tangent: [1, 0, 1], cross: [0, 1, u], crossTangent: [0, 0, 1] }),
  (v: number): Jet => ({ point: [0, v, 0], tangent: [0, 1, 0], cross: [1, 0, v], crossTangent: [0, 0, 1] }),
];

function close(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): void {
  a.forEach((x, k) => assert.ok(Math.abs(x - b[k]!) < 1e-14, `${a} vs ${b}`));
}

describe("evaluateHermiteGregory64", () => {
  test("reproduces a bilinear saddle and its partials inside the square", () => {
    for (const [u, v] of [
      [0.3, 0.6],
      [0.5, 0.5],
      [0.9, 0.1],
    ] as const) {
      const r = evaluateHermiteGregory64(saddle, u, v);
      close(r.point, [u, v, u * v]);
      close(r.du, [1, 0, v]);
      close(r.dv, [0, 1, u]);
    }
  });

  test("interpolates the boundary at the corners", () => {
    const r = evaluateHermiteGregory64(saddle, 1, 1);
    close(r.point, [1, 1, 1]);
    close(r.du, [1, 0, 1]);
    close(r.dv, [0, 1, 1]);
  });

  test("refuses fewer than four edges or a point off the unit square", () => {
    assert.throws(() => evaluateHermiteGregory64(saddle.slice(0, 3), 0.5, 0.5), /Four compatible boundary jet fields/);
    assert.throws(() => evaluateHermiteGregory64(saddle, -0.1, 0.5), /Four compatible boundary jet fields/);
  });

  test("reuses boundary jets at corners without duplicate edge evaluations (NM14)", () => {
    let calls: number = 0;
    const counted: IAutoMovieEvaluateHermiteGregory64.Boundary[] = saddle.map(
      (fn) => (t: number) => {
        calls += 1;
        return fn(t);
      },
    );
    const r = evaluateHermiteGregory64(counted, 1, 1);
    close(r.point, [1, 1, 1]);
    close(r.du, [1, 0, 1]);
    close(r.dv, [0, 1, 1]);
    // At corner (1, 1), atU and atV coincide with corner jets: <= 8 edge calls instead of 12.
    assert.ok(calls <= 8, `expected <= 8 boundary calls at corner, got ${calls}`);
  });
});
