import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieEvaluateHermiteGregory64 } from "@automovie/interface";

import { TURNED_FRAMES } from "../../test/engine/TURNED_FRAMES";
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

  test("reproduces a surface that is cubic one way and a wave the other, in any direction and size", () => {
    // Cubic blending along u leaves nothing of a surface that is cubic in u for every v, whatever it does along v.
    const at = (u: number, v: number): AutoMovieVector3Tuple[] => {
      const [s1, c1, s2, c2, s3, c3] = [Math.sin(v), Math.cos(v), Math.sin(2 * v), Math.cos(2 * v), Math.sin(3 * v), Math.cos(3 * v)];
      return [
        [u + 0.5 * u ** 3 * c2, v + u * u * s3, u * (1 - u) * c1],
        [1 + 1.5 * u * u * c2, 2 * u * s3, (1 - 2 * u) * c1],
        [-(u ** 3) * s2, 1 + 3 * u * u * c3, -u * (1 - u) * s1],
        [-3 * u * u * s2, 6 * u * c3, -(1 - 2 * u) * s1],
      ];
    };
    for (const size of [1e-3, 1, 1e6])
      for (const { turn } of TURNED_FRAMES) {
        const placed = (u: number, v: number): AutoMovieVector3Tuple[] =>
          at(u, v).map(([x, y, z]) => turn([size * x, size * y, size * z]));
        // The derivative across the bottom and top runs along v, and across the right and left along u.
        const alongU = (v: number) => (u: number): Jet => {
          const [point, du, dv, twist] = placed(u, v);
          return { point: point!, tangent: du!, cross: dv!, crossTangent: twist! };
        };
        const alongV = (u: number) => (v: number): Jet => {
          const [point, du, dv, twist] = placed(u, v);
          return { point: point!, tangent: dv!, cross: du!, crossTangent: twist! };
        };
        const edges: IAutoMovieEvaluateHermiteGregory64.Boundary[] = [alongU(0), alongV(1), alongU(1), alongV(0)];
        for (const [u, v] of [[0.25, 0.75], [0.6, 0.35], [0.9, 0.9], [0, 0.4], [1, 1]] as const) {
          const r = evaluateHermiteGregory64(edges, u, v);
          [r.point, r.du, r.dv].forEach((actual, row) =>
            actual.forEach((value, axis) =>
              assert.ok(Math.abs(value - placed(u, v)[row]![axis]!) <= 1e-12 * size, `row ${row} at ${u}, ${v}: ${actual}`)));
        }
      }
  });

  test("interpolates the boundary at the corners", () => {
    const r = evaluateHermiteGregory64(saddle, 1, 1);
    close(r.point, [1, 1, 1]);
    close(r.du, [1, 0, 1]);
    close(r.dv, [0, 1, 1]);
  });

  test("reproduces the saddle at a subnormal distance from a corner", () => {
    for (const [u, v] of [
      [1e-310, 1e-310],
      [1e-310, 3e-310],
      [Number.MIN_VALUE, 0],
      [0, Number.MIN_VALUE],
      [1e-310, 1],
      [1, 1e-310],
    ] as const) {
      const r = evaluateHermiteGregory64(saddle, u, v);
      close(r.point, [u, v, u * v]);
      close(r.du, [1, 0, v]);
      close(r.dv, [0, 1, u]);
    }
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
