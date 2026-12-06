import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { valued } from "./valued";

test("valued reports the value with the entry's key and unit and the given source", () => {
  const source = { type: "cited" as const, citation: "Winter 2009" };
  assert.deepEqual(
    valued({ key: "drive.swing", value: 0.8, unit: "s", source: { type: "provisional", missing: "x" } }, 1.1, true, source),
    { value: 1.1, use: { key: "drive.swing", value: 1.1, unit: "s", source, overridden: true } },
  );
});
