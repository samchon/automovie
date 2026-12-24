import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { regular } from "./regular";
import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionConnect } from "../../../geometry/loft/IAutoMovieLoftSectionConnect";

describe("regular", () => {
  const layer = (y: number, curvatures?: number[]): IAutoMovieLoftChain.ILayer => ({
    y,
    coefficients: [1, 0],
    slopes: [0, 0],
    ...(curvatures === undefined ? {} : { curvatures }),
  });
  const chain = (layers: IAutoMovieLoftChain.ILayer[], sectionSpans?: IAutoMovieLoftSectionConnect.ISpan[]): IAutoMovieLoftChain => ({
    name: "c",
    order: 1,
    rule: "polar",
    samples: 4,
    layers,
    ...(sectionSpans === undefined ? {} : { sectionSpans }),
  });

  test("admits a sourceless chain whose every layer carries curvatures", () => {
    assert.equal(regular(chain([layer(0, [0, 0]), layer(10, [0, 0])])), true);
  });

  test("refuses a sourceless chain with a layer lacking curvatures", () => {
    assert.equal(regular(chain([layer(0, [0, 0]), layer(10)])), false);
  });

  test("requires curvatures at both ends of a span under a basis law", () => {
    const basis = { kind: "basis", from: 0, to: 10 } as unknown as IAutoMovieLoftSectionConnect.ISpan;
    assert.equal(regular(chain([layer(0, [0, 0]), layer(10, [0, 0])], [basis])), true);
    assert.equal(regular(chain([layer(0, [0, 0]), layer(10)], [basis])), false);
  });

  test("admits a span without curvatures under a mixed law", () => {
    const mixed = { kind: "mixed", from: 0, to: 10 } as unknown as IAutoMovieLoftSectionConnect.ISpan;
    assert.equal(regular(chain([layer(0), layer(10)], [mixed])), true);
  });
});
