import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionJoin } from "@automovie/interface";

import { raiseSolidBlendGuide } from "./raiseSolidBlendGuide";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import type { IAutoMovieSolidBlendChain } from "../../geometry/solid/IAutoMovieSolidBlendChain";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

describe("raiseSolidBlendGuide", () => {
  // A flat strip (u, 0, v) across a blend 10 mm long.
  const surface: IAutoMovieSolidSurface = {
    name: "blend",
    orientation: 1,
    jet: (u, v) => ({ success: true, value: {
      p: [u, 0, v],
      u: [1, 0, 0],
      v: [0, 0, 1],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [0, 0, 0],
    } }),
  };
  const blend = (curve: AutoMovieVector3Tuple[]): IAutoMovieSolidBlendChain.IBlend =>
    ({ length: 10, curve }) as unknown as IAutoMovieSolidBlendChain.IBlend;
  // The lowest contact stands at height -1; a 0.3 share of the 10 mm chord lifts the target to 2.
  const curve: AutoMovieVector3Tuple[] = [
    [0, -1, 0],
    [0, 0, 0],
    [0, 2, 0],
  ];
  const guide = (direction: AutoMovieVector3Tuple, chordShare: number): IAutoMovieConstructionJoin.IInteriorGuide =>
    ({ direction, chordShare }) as IAutoMovieConstructionJoin.IInteriorGuide;
  const near = (actual: readonly number[], expected: readonly number[]): void =>
    actual.forEach((x, i) => assert.ok(Math.abs(x - expected[i]!) < 1e-12, `${i}: ${x} vs ${expected[i]}`));

  test("raises the centre to the target and tapers the rise toward both rails", () => {
    const raised = requireGeometryValue(raiseSolidBlendGuide(surface, blend(curve), guide([0, 2, 0], 0.3)))!;
    const centre = requireGeometryValue(raised.jet(5, 0.4));
    near(centre.p, [5, 2, 0.4]);
    near(centre.u, [1, 0, 0]);
    // taper'' = 384 q (q1² - q) / span² = -0.24 at the centre.
    near(centre.uu, [0, -0.48, 0]);
    // At a quarter, the taper 64 q³ with q = 3/16 scales the rise.
    const quarter = requireGeometryValue(raised.jet(2.5, 0));
    near(quarter.p, [2.5, 2 * 64 * (3 / 16) ** 3, 0]);
    near(requireGeometryValue(raised.point!(2.5, 0)), quarter.p);
  });

  test("keeps the owner at and past both rails", () => {
    const raised = requireGeometryValue(raiseSolidBlendGuide(surface, blend(curve), guide([0, 1, 0], 0.3)))!;
    for (const u of [-1, 0, 10, 11]) assert.deepEqual(raised.jet(u, 0.4), surface.jet(u, 0.4));
  });

  test("keeps a centre already above the target", () => {
    const raised = requireGeometryValue(raiseSolidBlendGuide(surface, blend(curve), guide([0, 1, 0], 0.05)))!;
    assert.deepEqual(raised.jet(5, 0.4), surface.jet(5, 0.4));
  });

  test("refuses a guide without a direction, contacts or a positive lift", () => {
    assert.equal(requireGeometryValue(raiseSolidBlendGuide(surface, blend(curve), guide([0, 0, 0], 0.3))), null);
    assert.equal(requireGeometryValue(raiseSolidBlendGuide(surface, blend([]), guide([0, 1, 0], 0.3))), null);
    assert.equal(requireGeometryValue(raiseSolidBlendGuide(surface, blend(curve), guide([0, 1, 0], 0))), null);
  });

  test("states a jet1 with 0-ULP parity and caches mid-span evaluations per clock across rows", (): void => {
    let d2Calls: number = 0;
    let d1Calls: number = 0;
    const tracked: IAutoMovieSolidSurface = {
      name: "blend.tracked",
      orientation: 1,
      jet: (u: number, v: number) => {
        ++d2Calls;
        return {
          success: true,
          value: {
            p: [u, 0.25 * Math.sin(v), v],
            u: [1, 0, 0],
            v: [0, 0.25 * Math.cos(v), 1],
            uu: [0, 0, 0],
            uv: [0, 0, 0],
            vv: [0, -0.25 * Math.sin(v), 0],
          },
        };
      },
    };
    tracked.jet1 = (u: number, v: number) => {
      ++d1Calls;
      return {
        success: true,
        value: {
          p: [u, 0.25 * Math.sin(v), v],
          u: [1, 0, 0],
          v: [0, 0.25 * Math.cos(v), 1],
        },
      };
    };
    const raised: IAutoMovieSolidSurface = requireGeometryValue(
      raiseSolidBlendGuide(tracked, blend(curve), guide([0, 1, 0], 0.3)),
    )!;
    assert.equal(d2Calls, 0);
    const read1: IAutoMovieSolidSurface["jet1"] = raised.jet1;
    assert.ok(read1 !== undefined);
    d1Calls = 0;
    const rows: readonly number[] = [1, 2, 3, 4, 6, 7, 8, 9];
    const clocks: readonly number[] = [0.2, 0.9, 1.7];
    const results1: ISolidSurfaceJet1[] = [];
    for (const u of rows)
      for (const v of clocks)
        results1.push(requireGeometryValue(read1(u, v)));
    // Each (u, v) evaluates once plus exactly one cached mid-span evaluation per distinct clock.
    assert.equal(d2Calls, 0);
    assert.equal(d1Calls, rows.length * clocks.length + clocks.length);

    let idx: number = 0;
    for (const u of rows)
      for (const v of clocks) {
        const expected: IAutoMovieSolidSurface.IJet = requireGeometryValue(
          raised.jet(u, v),
        );
        const actual: ISolidSurfaceJet1 = results1[idx++]!;
        for (let k: number = 0; k < 3; ++k) {
          assert.ok(Object.is(actual.p[k], expected.p[k]));
          assert.ok(Object.is(actual.u[k], expected.u[k]));
          assert.ok(Object.is(actual.v[k], expected.v[k]));
        }
      }
  });
});
