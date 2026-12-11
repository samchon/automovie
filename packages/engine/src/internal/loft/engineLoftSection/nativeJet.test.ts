import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLoftSectionBoundary, IAutoMovieLoftSectionConnectSpanMixed, IAutoMovieLoftViewRead, IAutoMovieLoftViewSource, IAutoMovieViewOutline } from "@automovie/interface";

import { create as outline } from "../../curve/engineViewOutline/create";
import { create } from "../engineLoftSectionBoundary/create";
import { read } from "../engineLoftSectionBoundary/read";
import { jet } from "../engineLoftSectionNative/jet";
import { jets } from "../engineLoftViewRead/jets";
import { admitted } from "./admitted";
import { nativeJet } from "./nativeJet";

const line = (a: number, b: number = a): IAutoMovieViewOutline.IOutline => {
  const out: IAutoMovieViewOutline.IResult = outline({
    knots: [
      { site: "low", station: 0, value: a },
      { site: "high", station: 10, value: b },
    ],
  });
  if (!out.success) throw new Error(out.errors.map(({ reason }) => reason).join("\n"));
  assert.ok(out.value !== null);
  return out.value;
};
const view: IAutoMovieLoftViewSource.ISource = {
  kind: "view",
  extents: [line(2, 4), line(3), line(-1, -3), line(-5)],
  fullness: { kind: "shoulder", owner: line(0.4), departures: null },
  domain: [0, 10],
  caps: [],
};
const at = (s: number): IAutoMovieLoftViewRead.IJets => ({
  extents: [0.1, 0.2, 0.3, 0.4].map((k: number, q: number): [number, number, number] => {
    const v: number = (1 + q) * Math.exp(k * s);
    return [v, k * v, k * k * v];
  }),
  shoulders: [0.3, 0.4, 0.5, 0.6].map((v: number): [number, number, number] => [v, 0, 0]),
});
const bridge: IAutoMovieLoftSectionBoundary.IBridge = admitted(create({ station: 0, inputs: at(0) }, { station: 10, inputs: at(10) }));
const span = (native: unknown): IAutoMovieLoftSectionConnectSpanMixed => ({ native }) as unknown as IAutoMovieLoftSectionConnectSpanMixed;

describe("nativeJet", () => {
  test("reads a view native law through its station jets", () => {
    for (const phi of [0.3, 2.2, 4.4]) assert.deepEqual(nativeJet(span(view), 5)(phi), jet(admitted(jets(view, 5)))(phi));
  });

  test("reads a scalar bridge through its interpolated station jets", () => {
    for (const phi of [0.3, 2.2, 4.4]) assert.deepEqual(nativeJet(span(bridge), 2.5)(phi), jet(admitted(read(bridge, 2.5)))(phi));
    // At the bridge's end it reads the exact endpoint inputs.
    assert.deepEqual(nativeJet(span(bridge), 10)(1.1), jet(at(10))(1.1));
  });

  test("throws the native law's refusal", () => {
    assert.throws(() => nativeJet(span(bridge), 11), /outside station/);
  });
});
