import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IAutoMovieEnvironmentSteps } from "@automovie/interface";

import type { IEnvironmentFinding } from "./IEnvironmentFinding";
import { sizeEnvironmentFlight } from "./sizeEnvironmentFlight";

describe("sizeEnvironmentFlight", (): void => {
  it("refuses risers and goings outside their stated limits", (): void => {
    const cases: readonly [
      steps: IAutoMovieEnvironmentSteps,
      rise: number,
      length: { readonly run: number } | { readonly going: number },
      expected: number,
      reason: RegExp,
    ][] = [
      [
        { count: 4, maximumRiser: 0.2 },
        1,
        { run: 1 },
        0.25,
        /above the greatest/,
      ],
      [
        { count: 4, minimumRiser: 0.3 },
        1,
        { run: 1 },
        0.25,
        /below the least/,
      ],
      [
        { count: 2, maximumGoing: 0.2 },
        1,
        { run: 1 },
        0.5,
        /above the greatest/,
      ],
      [
        { count: 2, minimumGoing: 0.6 },
        1,
        { run: 1 },
        0.5,
        /below the least/,
      ],
    ];
    for (const [steps, rise, length, expected, reason] of cases) {
      const findings: IEnvironmentFinding[] = [];
      assert.equal(
        sizeEnvironmentFlight(
          steps,
          rise,
          length,
          "steps",
          (finding) => findings.push(finding),
        ),
        null,
      );
      assert.equal(findings.length, 1);
      assert.equal(findings[0]!.axis, "steps");
      assert.equal(findings[0]!.value, expected);
      assert.match(findings[0]!.reason, reason);
    }
  });

  it("reports a riser and a going that both leave their limits", (): void => {
    const findings: IEnvironmentFinding[] = [];
    assert.equal(
      sizeEnvironmentFlight(
        { count: 4, maximumRiser: 0.2, maximumGoing: 0.2 },
        1,
        { run: 1 },
        "steps",
        (finding) => findings.push(finding),
      ),
      null,
    );
    assert.equal(findings.length, 2);
    assert.match(findings[0]!.reason, /riser/);
    assert.match(findings[1]!.reason, /going/);
  });
});
