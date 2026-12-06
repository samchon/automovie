import type { IAutoMovieLoftChain, IAutoMovieLoftSurfaceJet } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { at } from "./at";

const J = { p: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1], uu: [2, 0, 0], uv: [0, 2, 0], vv: [0, 0, 2] };
const solid = (read: (s: number, t: number) => typeof J): IAutoMovieLoftChain =>
  ({ name: "solid", layers: [{ y: 0 }, { y: 1 }], solid: { surface: { jet: read } } }) as unknown as IAutoMovieLoftChain;

void test("renames a solid surface's u, v jet to the chart's s, t jet", (): void => {
  const seen: number[][] = [];
  const jet: IAutoMovieLoftSurfaceJet = at(
    solid((s: number, t: number): typeof J => {
      seen.push([s, t]);
      return J;
    }),
    0.5,
    0.25,
  );
  assert.deepEqual(seen, [[0.5, 0.25]]);
  assert.deepEqual(jet, { p: J.p, s: J.u, t: J.v, ss: J.uu, st: J.uv, tt: J.vv });
});

void test("refuses a station outside a solid chain's layers", (): void => {
  assert.throws(() => at(solid((): typeof J => J), 2, 0), /Station 2 is outside chain solid/);
});
