import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";

import { solidFootOf } from "./solidFootOf";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

/* A cylinder of radius 2 about z: u is height on the domain, v the phase. */
const cylinder = (domain: [number, number]): IAutoMovieSolidSurface => ({
  name: "cylinder",
  orientation: 1,
  domain,
  period: 2 * Math.PI,
  jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({
    success: true,
    value: {
      p: [2 * Math.cos(v), 2 * Math.sin(v), u],
      u: [0, 0, 1],
      v: [-2 * Math.sin(v), 2 * Math.cos(v), 0],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [-2 * Math.cos(v), -2 * Math.sin(v), 0],
    },
  }),
});

describe("solidFootOf", () => {
  test("drops a point outside or inside the cylinder radially onto it", () => {
    // From (5 cos 1, 5 sin 1, 3) the nearest point is (2 cos 1, 2 sin 1, 3), 3 away.
    const outside = requireGeometryValue(solidFootOf(cylinder([-10, 10]), [5 * Math.cos(1), 5 * Math.sin(1), 3], [2.5, 0.6], 1e-12));
    assert(outside !== null);
    assert(Math.abs(outside.u - 3) < 1e-10 && Math.abs(outside.v - 1) < 1e-10);
    assert(Math.abs(outside.distance - 3) < 1e-10);
    assert(Math.abs(outside.point[0] - 2 * Math.cos(1)) < 1e-10 && Math.abs(outside.point[2] - 3) < 1e-10);
    // From inside, at radius 1, the foot lies radially outward at the same phase and height.
    const inside = requireGeometryValue(solidFootOf(cylinder([-10, 10]), [Math.cos(-0.5), Math.sin(-0.5), -1], [0, 0], 1e-12));
    assert(inside !== null);
    assert(Math.abs(inside.u + 1) < 1e-10 && Math.abs(inside.v + 0.5) < 1e-10 && Math.abs(inside.distance - 1) < 1e-10);
  });

  test("refuses a guess off the domain, a foot beyond it and a degenerate chart", () => {
    assert.equal(requireGeometryValue(solidFootOf(cylinder([-1, 1]), [5, 0, 0], [3, 0], 1e-12)), null);
    assert.equal(requireGeometryValue(solidFootOf(cylinder([-1, 1]), [5, 0, 3], [0, 0], 1e-12)), null);
    const pinched: IAutoMovieSolidSurface = { ...cylinder([-10, 10]), jet: (u: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({ success: true, value: { p: [0, 0, u], u: [0, 0, 1], v: [0, 0, 0], uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0] } }) };
    assert.equal(requireGeometryValue(solidFootOf(pinched, [1, 0, 0], [0, 0], 1e-12)), null);
  });

  test("requires both tangent directions even at an exact landmark", (): void => {
    const small: number = Number.MIN_VALUE;
    const large: number = Number.MAX_VALUE;
    for (const swapped of [false, true]) {
      for (const [tangent, accepted] of [
        [[small, 0, 0], true],
        [[-large, 0, 0], true],
        [[3, 4, 0], true],
        [[0, 0, 0], false],
        [[large, large, 0], false],
      ] satisfies [AutoMovieVector3Tuple, boolean][]) {
        const other: AutoMovieVector3Tuple = [0, 0, 1];
        const u: AutoMovieVector3Tuple = swapped ? other : tangent;
        const v: AutoMovieVector3Tuple = swapped ? tangent : other;
        let calls: number = 0;
        const plane: IAutoMovieSolidSurface = {
          name: "plane",
          orientation: 1,
          jet(s, t) {
            ++calls;
            return {
              success: true,
              value: {
                p: [s * u[0] + t * v[0], s * u[1] + t * v[1], s * u[2] + t * v[2]],
                u, v, uu: [0, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
              },
            };
          },
        };
        const foot = requireGeometryValue(solidFootOf(plane, [0, 0, 0], [0, 0], 0));
        assert.equal(calls, 1);
        if (accepted) {
          assert.ok(foot !== null);
          assert.equal(foot.distance, 0);
          assert.equal(foot.u, 0);
          assert.equal(foot.v, 0);
        } else assert.equal(foot, null);
      }
    }
  });

  test("retains the original refusal from the owned surface jet", () => {
    const failure = refuseGeometry("surface", "The cylinder jet refused its chart.", {
      path: "$input.surface",
    });
    const surface: IAutoMovieSolidSurface = { ...cylinder([-10, 10]), jet: () => failure };
    assert.strictEqual(solidFootOf(surface, [3, 0, 0], [0, 0], 1e-12), failure);
  });
});
