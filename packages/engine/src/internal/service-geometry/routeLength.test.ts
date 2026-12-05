import type { IAutoMovieServiceSegment } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieEngineService } from "../../index";
import { routeLength } from "./routeLength";

test("sums each spatial span through a bend and a repeated point", () => {
  // The XZ diagonal is 5 m and the following vertical span is 12 m.
  const bent = segment([
    { x: -4, y: 2, z: 1 },
    { x: -1, y: 2, z: 5 },
    { x: -1, y: 2, z: 5 },
    { x: -1, y: 14, z: 5 },
  ]);
  assert.equal(routeLength(bent), 17);
  assert.equal(AutoMovieEngineService.routeLength(bent), 17);
});

test("returns zero when a route contains no pair of points", () => {
  for (const route of [[], [{ x: 1, y: 2, z: 3 }]]) {
    assert.equal(routeLength(segment(route)), 0);
  }
});

function segment(route: IAutoMovieServiceSegment["route"]): IAutoMovieServiceSegment {
  return {
    id: "branch",
    system: "water",
    from: "source",
    to: "sink",
    route,
    radius: 0.025,
    section: 0.002,
    penetrations: [],
  };
}
