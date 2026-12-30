import assert from "node:assert/strict";
import { test } from "vitest";

import { at } from "../../../internal/statement/at";
import { onPart } from "../../../internal/statement/onPart";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { strikeCases } from "./strikeCases";

useStageCompiler();

test.each([
  ["strike-punch-beyond-reach", "blow"],
  ["strike-chain-of-punches", "chain1"],
] as const)("%s releases the lead guard on %s/begin without a dwell", (name, first) => {
  const row = strikeCases().find((entry) => entry.name === name);
  assert.ok(row);
  const { statements } = row.stage("f-average");
  const group = (id: string) => {
    const act = statements.find((one) => one.id === id);
    assert.ok(act?.type === "group", id);
    return act;
  };
  const begin = (id: string) => findStatement(group(id), "begin", "instant").bounds;
  const beat = at("goes/guard");
  assert.deepEqual(begin(first), [{ after: beat, least: 0, most: 0 }]);
  for (const side of ["left", "right"] as const) {
    const hand = group("a " + side + " guard");
    assert.deepEqual(findStatement(hand, "arrival", "instant").bounds?.at(-1), { after: beat, least: 0, most: 0 });
    assert.deepEqual(findStatement(hand, "way/raises0/arrival", "instant").bounds?.at(-1),
      { after: at("@Striking/arrival"), least: 0, most: 0 });
    const goal = findStatement(hand, "way/raises0/way/arrives", "goal");
    assert.ok(goal.aim.type === "frame");
    assert.deepEqual(goal.aim.frame, onPart("a", side + "Palm"));
    if (side === "right" && first === "blow") {
      assert.equal(hand.statements.some(({ id }) => id === "end"), false);
      assert.deepEqual(goal.when, { type: "interval", from: at("@Reach/arrival"), to: null });
      continue;
    }
    // The second glove stays up while the first winds. Only the first hand has coincident bounds.
    if (side === "right") assert.deepEqual(begin("chain2"), [{ after: at("chain1/turn"), least: 0, most: 0 }]);
    const release = side === "left" ? first : "chain2";
    assert.deepEqual(findStatement(hand, "end", "instant").bounds?.at(-1),
      { after: at(release + "/begin"), least: 0, most: 0 });
    assert.deepEqual(findStatement(hand, "way/raises0/end", "instant").bounds?.at(-1),
      { after: at("@Striking/end"), least: 0, most: 0 });
    assert.deepEqual(goal.when, { type: "interval", from: at("@Reach/arrival"), to: at("@Reach/end"), atCoincidence: "moment" });
  }
});
