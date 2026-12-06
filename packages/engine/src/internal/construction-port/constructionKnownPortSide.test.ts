import type {
  AutoMovieVector2Tuple,
  IAutoMovieConstructionKnownPort,
  IAutoMovieConstructionKnownPortSource,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionKnownPortSide } from "./constructionKnownPortSide";

describe("constructionKnownPortSide", () => {
  const field: IAutoMovieSolidSurface = {
    name: "arm",
    orientation: 1,
    jet: (): IAutoMovieSolidSurface.IJet => ({
      p: [0, 0, 0],
      u: [1, 0, 0],
      v: [0, 1, 0],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [0, 0, 0],
    }),
  };
  const map: IAutoMovieConstructionKnownPortSource.IMap = {
    domain: [0, 1],
    transverse: [0, 1],
    point: (u: number, v: number): AutoMovieVector2Tuple => [u, v],
    jet: () => null,
  };
  const source = {
    fields: new Map([["arm", field]]),
    maps: new Map([["arm.map", map]]),
  } as unknown as IAutoMovieConstructionKnownPortSource;
  const side: IAutoMovieConstructionKnownPort.ISide = {
    field: "arm",
    map: "arm.map",
    boundary: "arm.end",
    material: "skin",
    binding: "arm.bind",
  };

  test("resolves the side's field and map owners", () => {
    const resolved = constructionKnownPortSide(source, side);
    assert.equal(resolved.field, field);
    assert.equal(resolved.map, map);
  });

  test("refuses an unknown field or map", () => {
    assert.throws(() => constructionKnownPortSide(source, { ...side, field: "leg" }), AutoMovieEngineLoftAdmissionError);
    assert.throws(() => constructionKnownPortSide(source, { ...side, map: "leg.map" }), AutoMovieEngineLoftAdmissionError);
  });

  test("refuses an empty boundary, material or binding reference", () => {
    for (const key of ["boundary", "material", "binding"] as const)
      assert.throws(
        () => constructionKnownPortSide(source, { ...side, [key]: "" }),
        /A known port has a missing original field\/map\/boundary\/material\/binding owner\./,
      );
  });
});
