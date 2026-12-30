import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { countRows } from "../../../internal/test/staging/countRows";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import { partnerCase } from "./partnerCase";
import { touchCase } from "./touchCase";

describe("Solo and partner touches", () => {
  for (const size of [8, 16]) {
    test.each(["alone", "together"] as const)(`read ${size} ends once %s and return only the leading end`, (style) => {
      const hands: [touchCase.IEnd, ...touchCase.IEnd[]] = [["leftPalm", "nose"]];
      const pair: [partnerCase.IEnd, ...partnerCase.IEnd[]] = [{ end: "leftPalm", on: "nose", fingers: "flat" }];
      for (let i = 1; i < size; ++i) {
        const end = i === size - 1 ? "rightPalm" : "leftIndexPad";
        hands.push([end, "nose"]);
        pair.push({ end: i === 2 ? "chin" : end, on: "nose", fingers: "flat", who: i === 3 ? "b" : "a" });
      }
      const counted = countRows(style === "alone" ? hands : pair);
      const row = style === "alone"
        ? touchCase(style, { touches: [{ arrives: 1, lasts: 1, ends: hands, fingers: { left: FINGERS.flat, right: FINGERS.flat } }] })
        : partnerCase(style, { touches: [{ arrives: 1, lasts: 1, ends: pair }] });
      const group = row.stage("f-average").statements.find((s) => s.id === "touch0");
      assert.ok(group?.type === "group");
      const way = findStatement(group, "way", "group");
      assert.ok(way.type === "group");
      const ids = way.statements.map(({ id }) => id);
      const leads = style === "alone" ? [0, size - 1] : [0, 2, 3, size - 1];
      assert.deepEqual(ids.filter((id) => id.startsWith("returns")), leads.map((i) => `returns${i}`));
      assert.deepEqual(ids.filter((id) => id.startsWith("shape")), leads.filter((i) => i !== 2).map((i) => `shape${i}`));
      assert.equal(counted(), size);
    });
  }
});
