import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { extendKeptSideConstructionPortBand } from "../construction-port/extendKeptSideConstructionPortBand";
import type { ICarrySolidBlendRailAcross } from "./ICarrySolidBlendRailAcross";
import type { ICarrySolidBlendRailChart } from "./ICarrySolidBlendRailChart";
import { carrySolidBlendRailRibbon } from "./carrySolidBlendRailRibbon";
import { carrySolidBlendRailRibbon1 } from "./carrySolidBlendRailRibbon1";
import type {
  IAutoMovieConstructionPortField,
} from "../../geometry/construction/IAutoMovieConstructionPortField";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

describe("carrySolidBlendRailRibbon", () => {
  const surface = (domain?: [number, number]): IAutoMovieSolidSurface => ({
    name: "owner",
    orientation: 1,
    ...(domain === undefined ? {} : { domain }),
    jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({
      success: true,
      value: {
        p: [u, v, u * v],
        u: [1, 0, v],
        v: [0, 1, u],
        uu: [0, 0, 0],
        uv: [0, 0, 1],
        vv: [0, 0, 0],
      },
    }),
  });
  // The rail stands at stations 2..4; directions reach from -1 to 2 across.
  const edge: ICarrySolidBlendRailChart = {
    at: (c: number) => ({ p: [3 + Math.sin(c), c], d1: [Math.cos(c), 1], d2: [-Math.sin(c), 0] }),
    jerk: () => [0, 0],
    u: { bounds: [2, 4] } as IAutoMovieConstructionPortField.IField,
  };
  const into: ICarrySolidBlendRailAcross = {
    at: (c: number) => ({ p: [Math.cos(c), 0.5], d1: [-Math.sin(c), 0], d2: [-Math.cos(c), 0] }),
    bounds: [-1, 2],
  };

  test("sweeps the kept side of each direction without a domain", () => {
    const ribbon = carrySolidBlendRailRibbon(surface(), edge, into, 0.5)!;
    assert.deepEqual(ribbon(0.3, 1.2), extendKeptSideConstructionPortBand(surface(), edge.at(1.2), into.at(1.2), 0.3));
  });

  test("admits a reach within the owner's station domain", () => {
    // Stations 2 - 0.5 = 1.5 through 4 + 0.5 * 2 = 5.
    assert.notEqual(carrySolidBlendRailRibbon(surface([1.5, 5]), edge, into, 0.5), null);
  });

  test("refuses a reach past the owner's station domain", () => {
    assert.equal(carrySolidBlendRailRibbon(surface([1.6, 5]), edge, into, 0.5), null);
    assert.equal(carrySolidBlendRailRibbon(surface([1.5, 4.9]), edge, into, 0.5), null);
  });

  test("carrySolidBlendRailRibbon1 matches D2 bitwise on (p, s, v) and caches per-clock edge/into/lambda=0 reads across shares", (): void => {
    let d2Calls: number = 0;
    let d1Calls: number = 0;
    let edgeCalls: number = 0;
    let intoCalls: number = 0;
    const trackedSurface: IAutoMovieSolidSurface = {
      name: "owner.tracked",
      orientation: 1,
      jet: (u: number, v: number): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        ++d2Calls;
        return surface().jet(u, v);
      },
    };
    trackedSurface.jet1 = (u: number, v: number) => {
      ++d1Calls;
      return {
        success: true,
        value: { p: [u, v, u * v], u: [1, 0, v], v: [0, 1, u] },
      };
    };
    const trackedEdge: ICarrySolidBlendRailChart = {
      ...edge,
      at: (c: number) => {
        ++edgeCalls;
        return edge.at(c);
      },
    };
    const trackedInto: ICarrySolidBlendRailAcross = {
      ...into,
      at: (c: number) => {
        ++intoCalls;
        return into.at(c);
      },
    };
    const ribbon1 = carrySolidBlendRailRibbon1(
      trackedSurface,
      trackedEdge,
      trackedInto,
      0.5,
    )!;
    const ribbon2 = carrySolidBlendRailRibbon(surface(), edge, into, 0.5)!;
    const shares: readonly number[] = [0, 0.05, 0.15, 0.25, 0.35, 0.5, 0.8];
    const clocks: readonly number[] = [0.4, 1.2];
    for (const s of shares) {
      for (const c of clocks) {
        const actual = ribbon1(s, c);
        const expected = ribbon2(s, c);
        assert.ok(actual.success && expected.success);
        for (let k: number = 0; k < 3; ++k) {
          assert.ok(Object.is(actual.value.p[k], expected.value.p[k]));
          assert.ok(Object.is(actual.value.s[k], expected.value.s[k]));
          assert.ok(Object.is(actual.value.v[k], expected.value.v[k]));
        }
      }
    }
    assert.equal(d2Calls, 0);
    assert.equal(edgeCalls, clocks.length);
    assert.equal(intoCalls, clocks.length);
    // The three reflected nodes coincide at the rail. Only interior shares
    // need two more samples beyond the one edge reading per clock.
    assert.equal(d1Calls, clocks.length + 2 * (shares.length - 1) * clocks.length);
  });
});
