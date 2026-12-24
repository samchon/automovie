import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { stageCase } from "./stageCase";

describe("stageCase", (): void => {
  test("a case keeps its bodies, its length and its acts", (): void => {
    const { staging, acts, findings, omitted } = stageCase("cup", { name: "handling-pick-up-carried", person: "f-small" });
    assert.deepEqual([findings, omitted], [[], []]);
    assert.deepEqual(staging.end, { type: "instant", id: "close" });
    const picks = acts.find(({ name }) => name === "picks");
    assert.deepEqual([...picks!.bodies].sort(), ["a", "load"]);
  });

  test("a case and a person that nobody knows are left out with a finding", (): void => {
    for (const plays of [{ name: "no-such-case", person: "f-small" }, { name: "handling-pick-up-carried", person: "nobody" }]) {
      const { staging, findings, omitted } = stageCase("cup", plays);
      assert.deepEqual([staging.bodies, findings.length, omitted], [[], 1, ["cup"]]);
    }
  });
});
