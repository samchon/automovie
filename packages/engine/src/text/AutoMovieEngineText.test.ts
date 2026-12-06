import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineText } from "../index";

test("orders UTF-16 units, including prefixes and distinct normalizations", (): void => {
  const compare = AutoMovieEngineText.compareCodeUnits;
  for (const [left, right, order] of [
    ["a", "a", 0],
    ["B", "a", -1],
    ["a", "B", 1],
    ["a", "ab", -1],
    ["caf\u00e9", "cafe\u0301", 1],
  ] as const) {
    assert.equal(compare(left, right), order);
  }
  const names = [
    "Beat10.json", "beat2.json", "BEAT1.json", "aShot.json",
    "AShot.json", "b-1.json", "b.1.json",
  ];
  assert.deepEqual(names.sort(compare), [
    "AShot.json", "BEAT1.json", "Beat10.json", "aShot.json", "b-1.json", "b.1.json", "beat2.json",
  ]);
});
