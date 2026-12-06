import type {
  IAutoMovieConstructionProfile,
  IAutoMovieConstructionProfileSource,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { admitConstructionProfileTopology } from "./admitConstructionProfileTopology";

describe("admitConstructionProfileTopology", () => {
  const curve = (period: number | undefined): IAutoMovieConstructionProfileSource.ICurve => ({
    domain: [0, 1],
    clock: [0, 1],
    ...(period === undefined ? {} : { period }),
    point: () => [0, 0],
    jet: () => null,
  });
  const definition = {
    loops: [
      {
        id: "outer",
        kind: "outer",
        orientation: 1,
        domain: [0, 1],
        pieces: [
          { id: "a", source: "first", clock: [0, 1], direction: 1, branch: "b" },
          { id: "b", source: "second", clock: [0, 1], direction: 1, branch: "b" },
        ],
      },
    ],
  } as IAutoMovieConstructionProfile;
  const source = (first: number | undefined, second: number | undefined): IAutoMovieConstructionProfileSource =>
    ({ curves: new Map([["first", curve(first)], ["second", curve(second)]]) }) as unknown as IAutoMovieConstructionProfileSource;

  test("admits positive and omitted periods", () => {
    admitConstructionProfileTopology(definition, source(1, undefined));
    admitConstructionProfileTopology(definition, source(undefined, 2 * Math.PI));
  });

  test("admits a piece whose source the source does not declare", () => {
    admitConstructionProfileTopology(definition, { curves: new Map() } as unknown as IAutoMovieConstructionProfileSource);
  });

  test("refuses the first piece whose declared period is not positive", () => {
    assert.throws(() => admitConstructionProfileTopology(definition, source(1, 0)), /Original piece b has no positive declared period/);
    assert.throws(() => admitConstructionProfileTopology(definition, source(-1, 0)), /Original piece a has no positive declared period/);
  });
});
