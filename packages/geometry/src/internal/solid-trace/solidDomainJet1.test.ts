import * as AutoMovieGeometrySolidTraceOperations from "../../operations/AutoMovieGeometrySolidTraceOperations";
import { AutoMovieGeometryViewAxis } from "../../geometry/surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryViewSection } from "../../geometry/surface/AutoMovieGeometryViewSection";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { AutoMovieGeometryViewLoft } from "../../geometry/loft/AutoMovieGeometryViewLoft";

import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidChainSurface } from "../solid-join/solidChainSurface";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";

import { solidDomainJet1 } from "./solidDomainJet1";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieViewLoft } from "../../geometry/loft/IAutoMovieViewLoft";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { IAutoMovieViewPart } from "../../geometry/loft/IAutoMovieViewPart";

const solidDomainJet = AutoMovieGeometrySolidTraceOperations.solidDomainJet;

describe("solidDomainJet1", (): void => {
  test("uses the surface's jet1 and matches solidDomainJet bitwise on (p, u, v)", (): void => {
    const stations: number[] = [0, 25, 50, 75, 100];
    const outline = (
      tag: string,
      sign: 1 | -1,
    ): IAutoMovieViewPart.IOutline => ({
      knots: stations.map(
        (
          station: number,
          i: number,
        ): IAutoMovieViewPart.IOutline["knots"][number] => ({
          site: `${tag}.${i}`,
          station,
          value: sign * (22 + 2 * Math.sin((Math.PI * station) / 100)),
        }),
      ),
    });
    const shoulder: IAutoMovieViewPart.IOutline = {
      knots: stations.map(
        (
          station: number,
          i: number,
        ): IAutoMovieViewPart.IOutline["knots"][number] => ({
          site: `s.${i}`,
          station,
          value: AutoMovieGeometryViewSection.ELLIPSE,
        }),
      ),
    };
    const part: IAutoMovieViewPart = {
      name: "tube",
      axis: AutoMovieGeometryViewAxis.straight([0, 0, 0], [1, 0, 0], [0, 1, 0]),
      stations,
      front: { positive: outline("fp", 1), negative: outline("fn", -1) },
      side: { positive: outline("sp", 1), negative: outline("sn", -1) },
      fullness: { kind: "shoulder", shoulder },
      order: 12,
      samples: 24,
    };
    const loft: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(part);
    assert.ok(loft.chain !== null);
    const chain: IAutoMovieLoftChain = loft.chain;
    const surface: IAutoMovieSolidSurface = requireGeometryValue(
      solidChainSurface(chain),
    );
    assert.ok(surface.jet1 !== undefined);

    // Out-of-domain station returns null cleanly.
    const outside: IAutoMovieResult<
      ISolidSurfaceJet1 | null,
      IAutoMovieGeometryError,
      null
    > = solidDomainJet1(surface, -1, 0);
    assert.equal(outside.success, true);
    assert.equal(outside.value, null);

    // Inside domain: matches solidDomainJet bitwise and returns unaliased tuples.
    for (const u of [0, 18.5, 50, 81.25, 100]) {
      for (const v of [0, 0.9, Math.PI, 5.2]) {
        const fast: ISolidSurfaceJet1 | null = requireGeometryValue(
          solidDomainJet1(surface, u, v),
        );
        const full: IAutoMovieSolidSurface.IJet | null = requireGeometryValue(
          solidDomainJet(surface, u, v),
        );
        assert.ok(fast !== null && full !== null);
        for (const key of ["p", "u", "v"] as const)
          for (let k: number = 0; k < 3; ++k)
            assert.ok(Object.is(fast[key][k], full[key][k]), `${u},${v},${key}[${k}]`);
      }
    }
  });
});
