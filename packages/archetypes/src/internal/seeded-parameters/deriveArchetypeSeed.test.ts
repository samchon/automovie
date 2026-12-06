import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { deriveArchetypeSeed } from "./deriveArchetypeSeed";

test("part seeds retain ID boundaries in the high 52 bits of FNV-1a", (): void => {
  assert.equal(deriveArchetypeSeed(7), 0x07f1c907b4b44);
  assert.equal(deriveArchetypeSeed(7, "ab", "c"), 0x45ae699673213);
  assert.equal(deriveArchetypeSeed(7, "a", "bc"), 0x273ab186b59ef);
});
