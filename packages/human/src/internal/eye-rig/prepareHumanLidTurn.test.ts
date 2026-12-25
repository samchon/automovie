import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanLidPoint } from "./IHumanLidPoint";
import { prepareHumanLidTurn } from "./prepareHumanLidTurn";

const at = (z: number): IHumanLidPoint => ({ rest: [Math.sqrt(1 - z * z), 0, z], gap: 0, turn: [0, 0, 0], lift: 0 });

describe("common pitch of the lids", (): void => {
  test("is whole on the gaze axis, none from each canthus on, and a parabola between", (): void => {
    const share: (z: number) => number = prepareHumanLidTurn(at(-0.8), at(0.6));
    assert.equal(share(0), 1);
    for (const z of [-1, -0.8, 0.6, 1]) assert.ok(Math.abs(share(z)) < 1e-12);
    assert.ok(Math.abs(share(-0.4) - 0.75) < 1e-12);
    assert.ok(Math.abs(share(0.3) - 0.75) < 1e-12);
  });
});
