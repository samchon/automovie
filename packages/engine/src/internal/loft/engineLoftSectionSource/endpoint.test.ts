import type { IAutoMovieLoftChain, IAutoMovieLoftSectionSource } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { endpoint } from "./endpoint";

const source = (): IAutoMovieLoftSectionSource.IEndpoint => ({
  kind: "endpoint",
  field: { kind: "basis", order: 1, rows: [[1, 2], [0, 0], [0, 0]] },
  snapshot: { kind: "basis", order: 1, rows: [[1, 2], [0, 0], [0, 0]] },
  binding: { station: 3, value: [1, 2], slope: [0, 0], curvature: null, unavailable: null },
});
const layer = (): IAutoMovieLoftChain.ILayer => ({
  y: 3,
  coefficients: [1, 2],
  slopes: [0, 0],
  sectionSource: source(),
});

describe("endpoint", () => {
  test("reads nothing from a layer without a section source", () => {
    assert.equal(endpoint({ y: 0, coefficients: [1, 2], slopes: [0, 0] }), null);
  });

  test("reads the source of a layer that still matches it", () => {
    const at: IAutoMovieLoftChain.ILayer = layer();
    assert.equal(endpoint(at), at.sectionSource);
    assert.equal(endpoint(at, 2), at.sectionSource);
  });

  test("refuses a rewritten layer, another width or a mutated field", () => {
    const rewritten: IAutoMovieLoftChain.ILayer = { ...layer(), coefficients: [1, 3] };
    assert.throws(() => endpoint(rewritten), /native boundary at station 3 is stale/);
    assert.throws(() => endpoint(layer(), 4), /stale or malformed/);
    const mutated: IAutoMovieLoftSectionSource.IEndpoint = {
      ...source(),
      field: { kind: "basis", order: 1, rows: [[1, 5], [0, 0], [0, 0]] },
    };
    assert.throws(() => endpoint({ ...layer(), sectionSource: mutated }), /stale or malformed/);
  });

  test("refuses an incomplete family even when its snapshot agrees", () => {
    const at: IAutoMovieLoftChain.ILayer = layer();
    const broken: IAutoMovieLoftSectionSource.IEndpoint = {
      ...at.sectionSource!,
      field: { kind: "basis", order: 0, rows: [[], [], []] },
      snapshot: { kind: "basis", order: 0, rows: [[], [], []] },
    };
    assert.throws(() => endpoint({ ...at, sectionSource: broken }), /stale or malformed/);
  });
});
