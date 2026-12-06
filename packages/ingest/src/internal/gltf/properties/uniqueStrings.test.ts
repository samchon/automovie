import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { uniqueStrings } from "./uniqueStrings";

describe("uniqueStrings", (): void => {
  test("drops repeats and sorts by UTF-16 code unit without changing its input", (): void => {
    const names: string[] = ["z", "A", "z", "ä", "a", "\u{1F600}", "￿"];
    // U+1F600 is the surrogate pair D83D DE00, which sorts before U+FFFF.
    assert.deepEqual(uniqueStrings(names), ["A", "a", "z", "ä", "\u{1F600}", "￿"]);
    assert.deepEqual(names, ["z", "A", "z", "ä", "a", "\u{1F600}", "￿"]);
    assert.deepEqual(uniqueStrings([]), []);
  });
});
