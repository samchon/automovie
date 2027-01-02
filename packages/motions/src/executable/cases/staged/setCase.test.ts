import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { onPart } from "../../../internal/statement/onPart";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { standsOn } from "../../../internal/whole-body/standsOn";
import { footRaised } from "./footRaised";
import { footing } from "./footing";
import { setCase } from "./setCase";

describe("Standing references in staged exercises", () => {
  for (const count of [8, 16]) {
    test(`${count} hip, chest and foot placements share one standing measure per person`, () => {
      const other = standsOn({ body: "b", stood: STAGE_START });
      const distances = new Set<unknown>();
      for (let i = 0; i < count; ++i) {
        const left = i % 2 === 0 ? 0.75 : 0.25;
        const centered = other.hipsOver({ leftSole: left, rightSole: 1 - left });
        assert.ok(centered.in.type === "between");
        assert.deepEqual(centered.in.members.map(({ weight }) => weight), [left, 1 - left]);
        const support = footing("leftHeel", {}, { from: "begin", to: null, sets: null });
        assert.deepEqual(support.b, onPart("a", "leftHeel"));
        for (const target of [setCase.hipsAt({ x: i }), setCase.chestAt({ z: i }), footRaised("left", { y: i }), centered]) {
          const distance = target.spread.distance;
          assert.ok(typeof distance === "object" && distance !== null && distance.type === "length");
          assert.deepEqual(distance.to, onPart(target === centered ? "b" : "a", "leftSole"));
          distances.add(distance.to);
        }
      }
      assert.equal(distances.size, 2);
    });
  }
});
