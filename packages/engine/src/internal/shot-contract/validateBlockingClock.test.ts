import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateBlockingClock } from "./validateBlockingClock";

describe("validateBlockingClock", (): void => {
  test("admits a script beat with a positive duration", (): void => {
    const out = new AutoMovieEngineViolationCollector();
    validateBlockingClock(out, [{ id: "hold" }], { beat: "hold", duration: 2 });
    assert.deepEqual(out.items, []);
  });

  test("reports each later duplicate, a missing beat and a non-positive duration independently", (): void => {
    const out = new AutoMovieEngineViolationCollector();
    validateBlockingClock(out, [{ id: "hold" }, { id: "hold" }, { id: "hold" }], { beat: "missing", duration: 0 });
    assert.deepEqual(
      out.items.map(({ kind, path }) => [kind, path]),
      [
        ["type", "$script.beats[1].id"],
        ["type", "$script.beats[2].id"],
        ["type", "$input.beat"],
        ["range", "$input.duration"],
      ],
    );
    assert.equal(out.items[1]!.expected, 'script beat id "hold" is duplicated; first declared at $script.beats[0].id');
    assert.equal(out.items[3]!.expected, "beat duration must be > 0 seconds, but was 0");
  });
});
