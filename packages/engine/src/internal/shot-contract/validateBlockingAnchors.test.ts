import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateBlockingAnchors } from "./validateBlockingAnchors";

describe("validateBlockingAnchors", (): void => {
  test("admits the closed beat range and equal adjacent times", (): void => {
    const out = new AutoMovieEngineViolationCollector();
    validateBlockingAnchors(out, "anchors", [{ t: 0, cue: "open" }, { t: 1, cue: "lift" }, { t: 1, cue: "turn" }, { t: 2, cue: "close" }], 2);
    assert.deepEqual(out.items, []);
  });

  test("refuses times outside the beat and times before their predecessor, in anchor order", (): void => {
    const out = new AutoMovieEngineViolationCollector();
    validateBlockingAnchors(out, "anchors", [{ t: 0, cue: "open" }, { t: 3, cue: "late" }, { t: -1, cue: "early" }], 2);
    assert.deepEqual(
      out.items.map(({ kind, path, value }) => [kind, path, value]),
      [
        ["range", "anchors[1].t", 3],
        ["range", "anchors[2].t", -1],
        ["range", "anchors[2].t", -1],
      ],
    );
    assert.equal(out.items[0]!.expected, 'anchor "late" must land within [0, 2] (the beat), but was 3');
    assert.equal(
      out.items[2]!.expected,
      'anchor "early" (t=-1) runs before its predecessor (t=3): the list order is the causal order',
    );
  });
});
