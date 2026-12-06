import type { IAutoMovieLoftViewSource, IAutoMovieViewOutline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { create } from "../../curve/engineViewOutline/create";
import { chained } from "./chained";

const constant = (v: number): IAutoMovieViewOutline.IOutline => {
  const out: IAutoMovieViewOutline.IResult = create({
    knots: [
      { site: "low", station: 0, value: v },
      { site: "high", station: 10, value: v },
    ],
  });
  if (!out.success) throw new Error(out.detail);
  return out.value;
};
const four = [constant(0.4), constant(0.4), constant(0.4), constant(0.4)] as const;
const split = [constant(1), constant(1), constant(0), constant(0.4)] as const;
const base = {
  kind: "view",
  extents: [constant(2), constant(2), constant(-2), constant(-2)],
  domain: [0, 10],
  caps: [],
} as const;
const top = (
  fullness: Partial<Extract<IAutoMovieLoftViewSource.ISource["fullness"], { kind: "top" }>>,
): IAutoMovieLoftViewSource.ISource => ({
  ...base,
  fullness: { kind: "top", shoulders: four, touch: null, splits: null, pieces: null, ...fullness },
});

describe("chained", () => {
  test("reads shoulder and plain top sources as four-quarter sections", () => {
    assert.equal(chained({ ...base, fullness: { kind: "shoulder", owner: four[0], departures: null } }), false);
    assert.equal(chained(top({})), false);
  });

  test("reads a top source with touch offsets, splits or split lists as a chain", () => {
    assert.equal(chained(top({ touch: four })), true);
    assert.equal(chained(top({ splits: [split, split, split, split] })), true);
    assert.equal(chained(top({ pieces: [[], [], [], []] })), true);
  });
});
