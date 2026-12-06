import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fromViolations } from "./fromViolations";

describe("fromViolations", (): void => {
  test("turns each violation into one diagnostic of the phase, in order", (): void => {
    const violations: IAutoMovieConstraintViolation[] = [
      { kind: "range", path: "$input.a", expected: "a must be > 0", value: -1, severity: "error" },
      { kind: "type", path: "$input.b", expected: "b must be an id", value: "x y", severity: "error" },
    ];
    const diagnostics = fromViolations("blocking", "blocking-invalid", violations);
    assert.deepEqual(
      diagnostics.map((d) => [d.code, d.phase, d.path, d.fact, d.violation]),
      [
        ["blocking-invalid", "blocking", "$input.a", "a must be > 0; received -1.", violations[0]],
        ["blocking-invalid", "blocking", "$input.b", 'b must be an id; received "x y".', violations[1]],
      ],
    );
    assert.equal(diagnostics[0]!.impact, "The blocking gate cannot emit a trustworthy registered shot while this constraint is unsatisfied.");
    assert.equal(diagnostics[1]!.recovery, "Correct $input.b according to the stated bound, then compile the same registered export again.");
  });

  test("no violation yields no diagnostic", (): void => {
    assert.deepEqual(fromViolations("stage", "stage-invalid", []), []);
  });
});
