import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

import { REPLACEMENT_FIXTURES } from "./replacement/ledger";

interface ICall {
  readonly module: string;
  readonly exportName: string;
  readonly method: string | null;
  readonly variants: readonly string[];
}
interface IEntry extends ICall {
  readonly target: string | null;
  readonly classification: string;
  readonly package: string;
}

const records = __dirname;
const inventory = JSON.parse(fs.readFileSync(path.join(records, "archetypeInventory.json"), "utf8")) as IEntry[];
const baseline = JSON.parse(fs.readFileSync(path.join(records, "archetypeBaseline.json"), "utf8")) as {
  readonly calls: readonly ICall[];
};

test("accounts for the migration records and validates the implemented replacement ledger", () => {
  assert.equal(baseline.calls.length, 518);
  const archetypeRows = inventory.filter((row) =>
    row.package === "archetypes" && row.classification !== "retired" && row.target !== null);
  assert.equal(archetypeRows.length, 1127);
  assert.equal(archetypeRows.filter((row) => row.module.startsWith("models/")).length, 496);
  assert.equal(archetypeRows.filter((row) => row.module.startsWith("templates/") || row.module.startsWith("primitives/")).length, 631);
  assert.equal(new Set(archetypeRows.map((row) => row.target)).size, 603);
  const originalRows = archetypeRows.filter((row) => row.module.startsWith("models/"));
  const currentRows = archetypeRows.filter((row) => !row.module.startsWith("models/"));
  const variants = (rows: readonly IEntry[]) => new Set(rows.flatMap((row) =>
    row.variants.map((variant) => `${row.target}#${variant}`)));
  assert.equal(variants(originalRows).size, 1329);
  assert.equal(variants(currentRows).size, 1958);
  assert.equal(originalRows.reduce((sum, row) => sum + row.variants.length, 0), 1335);

  const ids = new Set<string>();
  for (const fixture of REPLACEMENT_FIXTURES) {
    assert.equal(ids.has(fixture.id), false, `duplicate fixture ${fixture.id}`);
    ids.add(fixture.id);
    assert.equal(fixture.valid, true);
    assert.ok(fixture.criteria.length > 0, fixture.id);
    const current = inventory.find((row) =>
      row.module === fixture.currentCall.module &&
      row.exportName === fixture.currentCall.exportName &&
      row.method === fixture.currentCall.method);
    if (fixture.target === null) {
      assert.equal(current, undefined, `${fixture.id}: unexpected inventory call`);
      const source = path.resolve(__dirname, "../../..", fixture.currentCall.module);
      assert.ok(fs.existsSync(source), `${fixture.id}: missing public module`);
      assert.ok(fs.readFileSync(source, "utf8").includes(`export function ${fixture.currentCall.method}`), fixture.id);
    } else {
      assert.ok(current, `${fixture.id}: missing current call`);
    }
    if (fixture.target !== null) {
      assert.ok(archetypeRows.some((row) => row.target === fixture.target), `${fixture.id}: missing target`);
    }
    if (fixture.originalCall !== null) {
      const original = inventory.find((row) =>
        row.module === fixture.originalCall!.module &&
        row.exportName === fixture.originalCall!.exportName &&
        row.method === fixture.originalCall!.method);
      assert.ok(original, `${fixture.id}: missing original call`);
      assert.equal(original.target, fixture.target);
      assert.equal(original.classification === "retired", false);
    }
  }
});
