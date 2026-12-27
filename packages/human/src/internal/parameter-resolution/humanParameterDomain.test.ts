import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanParameterDomain } from "./humanParameterDomain";

describe("the domain of a number", (): void => {
  test("holds every finite measure of its sign", (): void => {
    for (const [sign, admitted, refused] of [
      ["positive", [1e-300, 1.7, 2720, 1e300], [0, -1, -Number.MIN_VALUE, -Number.MAX_VALUE]],
      ["unsigned", [0, 5], [-0.001, -Number.MIN_VALUE, -Number.MAX_VALUE]],
      ["signed", [-Number.MAX_VALUE, -40, -0, 0, 40, Number.MAX_VALUE], []],
    ] as const) {
      const { admits }: ReturnType<typeof humanParameterDomain> = humanParameterDomain({ type: "measure", sign });
      for (const value of admitted) assert.ok(admits(value), `${sign} ${value}`);
      for (const value of refused) assert.equal(admits(value), false, `${sign} ${value}`);
    }
  });

  test("names a nearest number only where one lies next to the refused one", (): void => {
    assert.equal(humanParameterDomain({ type: "measure", sign: "positive" }).nearest(-3), undefined);
    assert.equal(humanParameterDomain({ type: "measure", sign: "unsigned" }).nearest(-3), 0);
    const share: ReturnType<typeof humanParameterDomain> = humanParameterDomain({ type: "range", min: 0, max: 1 });
    assert.deepEqual([-3, 3, Number.MAX_VALUE].map(share.nearest), [0, 1, 1]);
  });
});
