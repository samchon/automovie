import assert from "node:assert/strict";
import { test } from "vitest";

import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { findStatement } from "../../../internal/test/staging/findStatement";
import { useStageCompiler } from "../../../internal/test/staging/useStageCompiler";
import { requireFixture } from "./places/requireFixture";
import { stairWay } from "./stairWay";

const { compiler } = useStageCompiler();

test.each(["left", "right"] as const)("the %s hand slides on the uphill left handrail", (hand) => {
  const { declaration, body } = stairWay.flight(hand === "right");
  assert.ok(declaration.type === "part-model");
  const sites = requireFixture(compiler().model.product(declaration, { type: "affordances" }));
  const [rail] = stairWay.rails(hand, STAGE_START, null);
  assert.ok(rail);
  const { a, b } = findStatement(rail, "way/holds", "relation");
  assert.ok(a.type === "offset" && a.from.type === "body");
  assert.equal(a.from.body, body.id);
  assert.equal(a.from.frame, "leftHandrail");
  const site = a.from.frame;
  assert.ok(sites.some(({ id }) => id === site), site);
  assert.ok(b.type === "offset" && b.from.type === "offset");
  assert.deepEqual(b.from.from, { type: "body", body: "a", frame: hand + "Palm" });
});
