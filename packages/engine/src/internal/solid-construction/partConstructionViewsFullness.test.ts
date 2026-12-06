import type { IAutoMovieConstructionOutline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { partConstructionViewsFullness } from "./partConstructionViewsFullness";

describe("partConstructionViewsFullness", () => {
  const share = (value: number): IAutoMovieConstructionOutline => ({ knots: [{ site: "a", station: 0.2, value }] });
  const quarters = (): [IAutoMovieConstructionOutline, IAutoMovieConstructionOutline, IAutoMovieConstructionOutline, IAutoMovieConstructionOutline] =>
    [share(0.1), share(0.2), share(0.3), share(0.4)];
  const scaled = [0.1, 0.2, 0.3, 0.4].map((value: number) => ({ knots: [{ site: "a", station: 200, value }] }));

  test("scales a girth as a length and its departures as shares", () => {
    assert.deepEqual(partConstructionViewsFullness({ type: "girth", girth: share(0.5), departures: quarters() }), {
      kind: "girth",
      girth: { knots: [{ site: "a", station: 200, value: 500 }] },
      departures: scaled,
    });
  });

  test("omits absent departures", () => {
    assert.deepEqual(partConstructionViewsFullness({ type: "girth", girth: share(0.5), departures: null }), {
      kind: "girth",
      girth: { knots: [{ site: "a", station: 200, value: 500 }] },
    });
    assert.deepEqual(partConstructionViewsFullness({ type: "shoulder", shoulder: share(0.5), departures: null }), {
      kind: "shoulder",
      shoulder: { knots: [{ site: "a", station: 200, value: 0.5 }] },
    });
  });

  test("keeps a shoulder and its departures as shares", () => {
    assert.deepEqual(partConstructionViewsFullness({ type: "shoulder", shoulder: share(0.5), departures: quarters() }), {
      kind: "shoulder",
      shoulder: { knots: [{ site: "a", station: 200, value: 0.5 }] },
      departures: scaled,
    });
  });

  test("keeps a top's four shoulders as shares", () => {
    assert.deepEqual(partConstructionViewsFullness({ type: "top", shoulders: quarters() }), { kind: "top", shoulders: scaled });
  });
});
