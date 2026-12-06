import { assert, test } from "../../../../../../test/src/support/unit";
import { prepareNearestEdge } from "./prepareNearestEdge";

test("prepareNearestEdge", async (t) => {
  const edge = prepareNearestEdge([
    { start: 0, end: 0.25 },
    { start: 0.75, end: 1 },
  ]);

  await t.test("measures to the nearest plant edge, inside or outside a plant", () => {
    assert.equal(edge(0.125), 0.125);
    assert.equal(edge(0.375), 0.125);
    assert.equal(edge(0.5), 0.25);
    assert.equal(edge(0.75), 0);
  });

  await t.test("is infinitely far from the plants of a foot with none", () => {
    assert.equal(prepareNearestEdge([])(0.5), Infinity);
  });
});
