import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieLoftChain, IAutoMovieLoftSectionBoundary, IAutoMovieLoftSectionConnect, IAutoMovieLoftSectionConnectSpanMixed, IAutoMovieLoftSectionSourceBinding, IAutoMovieLoftSectionSourceFamily, IAutoMovieLoftViewRead, IAutoMovieLoftViewSource, IAutoMovieViewOutline } from "@automovie/interface";

import { create as outline } from "../../curve/engineViewOutline/create";
import { create } from "../engineLoftSectionBoundary/create";
import { read } from "../engineLoftSectionBoundary/read";
import { jet as sectionJet } from "../engineLoftSectionNative/jet";
import { bind } from "../engineLoftSectionSource/bind";
import { jets } from "../engineLoftViewRead/jets";
import { admitted } from "./admitted";
import { familyJet } from "./familyJet";
import { nativeJet } from "./nativeJet";
import { otherJet } from "./otherJet";
import { jet } from "./jet";
import { jetProduct } from "./jetProduct";
import { weight } from "./types/weight";

const inputs: IAutoMovieLoftViewRead.IJets = {
  extents: [[2, 0, 0], [2, 0, 0], [2, 0, 0], [2, 0, 0]],
  shoulders: [[0.4, 0, 0], [0.4, 0, 0], [0.4, 0, 0], [0.4, 0, 0]],
};
const constant = (v: number): IAutoMovieViewOutline.IOutline => {
  const out: IAutoMovieViewOutline.IResult = outline({
    knots: [
      { site: "low", station: 0, value: v },
      { site: "high", station: 10, value: v },
    ],
  });
  if (!out.success) throw new Error(out.errors.map(({ reason }) => reason).join("\n"));
  assert.ok(out.value !== null);
  return out.value;
};
const data: IAutoMovieLoftViewSource.ISource = {
  kind: "view",
  extents: [constant(3), constant(2), constant(-2), constant(-3)],
  fullness: { kind: "shoulder", owner: constant(0.4), departures: null },
  domain: [0, 10],
  caps: [],
};
const layer = (y: number): IAutoMovieLoftChain.ILayer => ({ y, coefficients: [y, 1], slopes: [0, 0] });
const row = (y: number): IAutoMovieLoftSectionSourceBinding => ({ station: y, value: [y, 1], slope: [0, 0], curvature: null, unavailable: null });
const chain = (extra: Partial<IAutoMovieLoftChain>, layers: IAutoMovieLoftChain.ILayer[] = [layer(0), layer(5), layer(10)]): IAutoMovieLoftChain => ({
  name: "jet",
  basis: "spline",
  order: 1,
  rule: "polar",
  samples: 4,
  layers,
  ...extra,
});
const bridge = (from: number, to: number): IAutoMovieLoftSectionBoundary.IBridge => admitted(create({ station: from, inputs }, { station: to, inputs }));
const basis: IAutoMovieLoftSectionSourceFamily = { kind: "basis", order: 1, rows: [[10, 1], [0, 0], [0, 0]] };
const mixed = (field: IAutoMovieLoftSectionConnectSpanMixed["basis"]): IAutoMovieLoftSectionConnectSpanMixed => ({
  kind: "mixed",
  from: 5,
  to: 10,
  native: bridge(5, 10),
  nativeEnd: "bottom",
  basis: field,
});
const PHI: number[] = [0.3, 2.2, 4.4];

describe("jet", () => {
  test("prepares nothing for a chain without section sources or a station without an owner", () => {
    assert.equal(jet(chain({}), 3), null);
    assert.equal(jet(chain({ sectionSpans: [{ kind: "basis", from: 0, to: 10 }] }), 3), null);
  });

  test("reads a native source through its view jets", () => {
    const bound: IAutoMovieLoftChain = chain({ nativeSource: { kind: "view", data, rows: [row(0), row(5), row(10)] } });
    for (const phi of PHI) assert.deepEqual(jet(bound, 3)!(phi), sectionJet(admitted(jets(data, 3)))(phi));
  });

  test("reads a layer endpoint as its family", () => {
    const family: IAutoMovieLoftChain = chain({}, [layer(0), layer(5), { ...layer(10), sectionSource: bind(layer(10), basis) }]);
    for (const phi of PHI) assert.deepEqual(jet(family, 10)!(phi), familyJet(basis)(phi));
  });

  test("reads a native span through its bridge jets", () => {
    const law: IAutoMovieLoftSectionBoundary.IBridge = bridge(0, 5);
    const spans: IAutoMovieLoftChain = chain({ sectionSpans: [{ kind: "native", law }] });
    for (const phi of PHI) assert.deepEqual(jet(spans, 2.5)!(phi), sectionJet(admitted(read(law, 2.5)))(phi));
  });

  test("reads a mixed span's native law alone where its weight is whole and flat", () => {
    const span: IAutoMovieLoftSectionConnectSpanMixed = mixed(bind(layer(10), basis));
    const spans: IAutoMovieLoftChain = chain({ sectionSpans: [span as IAutoMovieLoftSectionConnect.ISpan] });
    for (const phi of PHI) assert.deepEqual(jet(spans, 5)!(phi), nativeJet(span, 5)(phi));
  });

  test("reads a bound basis endpoint's family at its own station", () => {
    const span: IAutoMovieLoftSectionConnectSpanMixed = mixed(bind(layer(10), basis));
    const spans: IAutoMovieLoftChain = chain({ sectionSpans: [span as IAutoMovieLoftSectionConnect.ISpan] });
    for (const phi of PHI) assert.deepEqual(jet(spans, 10)!(phi), familyJet(basis)(phi));
  });

  test("reads a view basis alone where the native weight vanishes flat", () => {
    const span: IAutoMovieLoftSectionConnectSpanMixed = mixed(data);
    const spans: IAutoMovieLoftChain = chain({ sectionSpans: [span as IAutoMovieLoftSectionConnect.ISpan] });
    for (const phi of PHI) assert.deepEqual(jet(spans, 10)!(phi), otherJet(span, 10)(phi));
  });

  test("blends both laws by the span weight inside the span", () => {
    const span: IAutoMovieLoftSectionConnectSpanMixed = mixed(bind(layer(10), basis));
    const spans: IAutoMovieLoftChain = chain({ sectionSpans: [span as IAutoMovieLoftSectionConnect.ISpan] });
    for (const phi of PHI)
      assert.deepEqual(jet(spans, 7.5)!(phi), jetProduct(nativeJet(span, 7.5)(phi), otherJet(span, 7.5)(phi), weight(span, 7.5)));
  });
});
