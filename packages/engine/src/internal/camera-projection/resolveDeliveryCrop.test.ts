import type { IAutoMovieDeliveryCrop } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveDeliveryCrop } from "./resolveDeliveryCrop";

describe("resolveDeliveryCrop", (): void => {
  test("returns the whole gate for an omitted crop and a copy otherwise", (): void => {
    const crop: IAutoMovieDeliveryCrop = { left: 0.1, top: 0.2, right: 0.9, bottom: 0.8 };
    const resolved: IAutoMovieDeliveryCrop = resolveDeliveryCrop(crop);
    assert.deepEqual(resolveDeliveryCrop(undefined), { left: 0, top: 0, right: 1, bottom: 1 });
    assert.deepEqual(resolved, crop);
    assert.notEqual(resolved, crop);
  });

  test("refuses edges outside [0, 1], empty axes and NaN edges", (): void => {
    for (const crop of [
      { left: -0.1, top: 0, right: 1, bottom: 1 },
      { left: 0, top: 0, right: 1.1, bottom: 1 },
      { left: 0.5, top: 0, right: 0.5, bottom: 1 },
      { left: 0, top: 0.6, right: 1, bottom: 0.4 },
      { left: Number.NaN, top: 0, right: 1, bottom: 1 },
    ] satisfies IAutoMovieDeliveryCrop[])
      assert.throws((): IAutoMovieDeliveryCrop => resolveDeliveryCrop(crop), RangeError);
  });
});
