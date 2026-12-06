import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ledger } from "./ledger";

type Row = Record<"path" | "sha256", string>;
const row = (path: string, sha256: string): Row => ({ path, sha256 });

describe("ledger", () => {
  test("accepts the same rows in any order", () => {
    ledger("files", [row("a", "1"), row("b", "2")], [row("b", "2"), row("a", "1")], "path", "sha256");
  });
  test("refuses a changed value by its key", () => {
    assert.throws(() => ledger("files", [row("a", "1")], [row("a", "9")], "path", "sha256"), { message: "take-provenance: files[a].sha256 changed since save" });
  });
  test("refuses a duplicate current key, then a missing and an added row", () => {
    assert.throws(() => ledger("files", [], [row("a", "1"), row("a", "1")], "path", "sha256"), { message: 'take-provenance: current files duplicate "a"' });
    assert.throws(() => ledger("files", [row("a", "1"), row("b", "2")], [row("a", "1")], "path", "sha256"), { message: 'take-provenance: files missing "b"' });
    assert.throws(() => ledger("files", [row("a", "1")], [row("a", "1"), row("c", "3")], "path", "sha256"), { message: 'take-provenance: files added "c"' });
  });
  test("refuses a saved key repeated against one current row", () => {
    assert.throws(() => ledger("files", [row("a", "1"), row("a", "1")], [row("a", "1")], "path", "sha256"), { message: 'take-provenance: files missing "a"' });
  });
});
