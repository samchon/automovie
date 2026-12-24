import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ISolidRailContactCache } from "./ISolidRailContactCache";
import { solidRailExplain } from "./solidRailExplain";
import type { IAutoMovieSolidAtlas } from "../../geometry/solid/IAutoMovieSolidAtlas";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidRail } from "../../geometry/solid/IAutoMovieSolidRail";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

const CHORD: number = 2;
const zero: AutoMovieVector3Tuple = [0, 0, 0];
/* A plane through the origin charted by two world vectors. */
function plane(name: string, along: AutoMovieVector3Tuple, across: AutoMovieVector3Tuple): IAutoMovieSolidSurface {
  return {
    name,
    orientation: 1,
    domain: [-100, 100],
    jet: (s: number, t: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({
      success: true,
      value: {
        p: [s * along[0] + t * across[0], s * along[1] + t * across[1], s * along[2] + t * across[2]],
        u: along,
        v: across,
        uu: zero,
        uv: zero,
        vv: zero,
      },
    }),
  };
}
/* The host: the plane z = 0, charted by x and y, with no boundary. */
const host: IAutoMovieSolidAtlas = {
  name: "host",
  faces: [plane("host", [1, 0, 0], [0, 1, 0])],
  kept: () => ({ success: true, value: true }),
  across: () => ({ success: true, value: null }),
};
/* The curve point at the origin, running along +x, with the given chart rates. */
const at = (rate: [number, number, number, number]): IAutoMovieSolidIntersection.IPoint => ({
  t: 0,
  s: 0,
  phi: 0,
  y: 0,
  theta: 0,
  face: 0,
  point: zero,
  tangent: [1, 0, 0],
  second: zero,
  rate,
  rate2: [0, 0, 0, 0],
  angle: Math.PI / 2,
});

describe("solidRailExplain", () => {
  test("keeps a projected lean parallel to +z under a rigidly shifted chart", () => {
    // The part x = t + s^2 / 10, z = s: at the rail point s = CHORD its u tangent is (CHORD / 5, 0, 1).
    const shifted: IAutoMovieSolidSurface = {
      name: "shifted part",
      orientation: 1,
      domain: [-10, 10],
      jet: (s: number, t: number): ReturnType<IAutoMovieSolidSurface["jet"]> => ({
        success: true,
        value: {
          p: [t + (s * s) / 10, 0, s],
          u: [s / 5, 0, 1],
          v: [1, 0, 0],
          uu: [0.2, 0, 0],
          uv: zero,
          vv: zero,
        },
      }),
    };
    const explained = solidRailExplain(shifted, host, at([0, 1, 1, 0]), "outside", { type: "chord", chord: CHORD }, CHORD, "lean", undefined, 1, true);
    assert(explained.rail !== null, explained.refusal ?? "");
    // World +z in the chart (u, v) at s = CHORD: u = 1 and v = -CHORD / 5.
    assert(Math.abs(explained.rail.partAcross[0] - 1) < 1e-9);
    assert(Math.abs(explained.rail.partAcross[1] + CHORD / 5) < 1e-9);
  });

  test("explains refusals by their premise with the quantities read", () => {
    const part: IAutoMovieSolidSurface = plane("part", [0, 0, 1], [1, 0, 0]);
    const off = solidRailExplain(part, host, { ...at([0, 1, 1, 0]), s: 500 }, "outside", { type: "chord", chord: CHORD }, CHORD);
    assert.equal(off.rail, null);
    assert.equal(off.refusal, "the part has no jet at the curve point");
    assert.equal(off.quantities.s, 500);
    assert.equal(off.quantities.partWidth, CHORD);
    const flat = solidRailExplain(plane("flat", [0, 0, 1], [0, 0, 2]), host, at([0, 1, 1, 0]), "outside", { type: "chord", chord: CHORD }, CHORD);
    assert.equal(flat.refusal, "the part's normal vanishes at the curve point");
    const hostOff = solidRailExplain(part, host, { ...at([0, 1, 1, 0]), y: -500 }, "outside", { type: "station", station: 1 }, CHORD);
    assert.equal(hostOff.refusal, "the host face has no jet at the curve point");
    assert.equal(hostOff.quantities.partStation, 1);
  });

  test("reuses cached host and part rail solves across projectLeanAtRail toggles with bitwise parity and mutation isolation", (): void => {
    let partJetCalls: number = 0;
    let hostJetCalls: number = 0;
    const shifted: IAutoMovieSolidSurface = {
      name: "shifted part",
      orientation: 1,
      domain: [-10, 10],
      jet: (s: number, t: number): ReturnType<IAutoMovieSolidSurface["jet"]> => {
        partJetCalls += 1;
        return {
          success: true,
          value: {
            p: [t + (s * s) / 10, 0, s],
            u: [s / 5, 0, 1],
            v: [1, 0, 0],
            uu: [0.2, 0, 0],
            uv: zero,
            vv: zero,
          },
        };
      },
    };
    const countedHost: IAutoMovieSolidAtlas = {
      name: "counted host",
      faces: [
        {
          name: "host",
          orientation: 1,
          domain: [-100, 100],
          jet: (s: number, t: number): ReturnType<IAutoMovieSolidSurface["jet"]> => {
            hostJetCalls += 1;
            return {
              success: true,
              value: {
                p: [s, t, 0],
                u: [1, 0, 0],
                v: [0, 1, 0],
                uu: zero,
                uv: zero,
                vv: zero,
              },
            };
          },
        },
      ],
      kept: () => ({ success: true, value: true }),
      across: () => ({ success: true, value: null }),
    };
    const contactSlot: { value: ISolidRailContactCache | undefined } = {
      value: undefined,
    };
    const curvePt: IAutoMovieSolidIntersection.IPoint = at([0, 1, 1, 0]);
    const first: IAutoMovieSolidRail.IExplanation = solidRailExplain(
      shifted,
      countedHost,
      curvePt,
      "outside",
      { type: "chord", chord: CHORD },
      CHORD,
      "lean",
      undefined,
      1,
      false,
      undefined,
      contactSlot,
    );
    assert(first.rail !== null, first.refusal ?? "");
    const partAfterFirst: number = partJetCalls;
    const hostAfterFirst: number = hostJetCalls;

    // Mutate returned arrays to verify cached jets/rails stay isolated.
    first.rail.partPoint[0] = 9999;
    first.rail.hostPoint[0] = -9999;

    // Flipping projectLeanAtRail reuses both cached part and host rail solves (0 extra jet calls).
    const second: IAutoMovieSolidRail.IExplanation = solidRailExplain(
      shifted,
      countedHost,
      curvePt,
      "outside",
      { type: "chord", chord: CHORD },
      CHORD,
      "lean",
      undefined,
      1,
      true,
      undefined,
      contactSlot,
    );
    assert(second.rail !== null, second.refusal ?? "");
    assert.equal(partJetCalls, partAfterFirst);
    assert.equal(hostJetCalls, hostAfterFirst);

    const direct: IAutoMovieSolidRail.IExplanation = solidRailExplain(
      shifted,
      countedHost,
      curvePt,
      "outside",
      { type: "chord", chord: CHORD },
      CHORD,
      "lean",
      undefined,
      1,
      true,
    );
    assert(direct.rail !== null, direct.refusal ?? "");
    assert.deepEqual(second.rail, direct.rail);
    assert.deepEqual(second.quantities, direct.quantities);
  });
});
