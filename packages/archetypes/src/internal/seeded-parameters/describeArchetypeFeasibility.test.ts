import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { describeArchetypeFeasibility } from "./describeArchetypeFeasibility";

test("reads a range by whichever bounds it has, with its unit", (): void => {
  for (const [minimum, maximum, unit, text] of [
    [0.4, 0.9, "m", "0.4 to 0.9 m"],
    [2, null, "m/s", "at least 2 m/s"],
    [null, 30, "degrees", "at most 30 degrees"],
    [null, null, "kg", "any kg"],
    [1, 3, "", "1 to 3"],
    [null, null, "", "any"],
  ] satisfies [number | null, number | null, string, string][])
    assert.equal(describeArchetypeFeasibility({ kind: "range", minimum, maximum, unit }), text);
});

test("lists alternatives, or says there are none", (): void => {
  assert.equal(describeArchetypeFeasibility({ kind: "alternatives", values: ["oak", "ash"] }), "oak, ash");
  assert.equal(describeArchetypeFeasibility({ kind: "alternatives", values: [] }), "none");
});
