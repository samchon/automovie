import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { firstHingedSwivelSweptCandidate } from "./firstHingedSwivelSweptCandidate";

describe("firstHingedSwivelSweptCandidate", () => {
  test("probes the first step of the first branch once and caches it", () => {
    let probes: number = 0;
    const branch = {
      probe: (angle: number): number => (++probes, angle),
      steps: [] as (number | undefined)[],
      refined: [],
      refused: null,
    };
    assert.deepEqual(firstHingedSwivelSweptCandidate([branch]), {
      candidate: 0,
      skipped: false,
    });
    firstHingedSwivelSweptCandidate([branch]);
    assert.equal(probes, 1);
    assert.equal(branch.steps[0], 0);
  });

  test("skips refused windows of ±2 steps and reports the skip", () => {
    // Refuse every window whose low end lies below 8°: the first kept step is 10°.
    const branch = {
      probe: (angle: number): number => angle,
      steps: [] as (number | undefined)[],
      refined: [],
      refused: (low: number): boolean => low < 8,
    };
    assert.deepEqual(firstHingedSwivelSweptCandidate([branch]), {
      candidate: 10,
      skipped: true,
    });
  });

  test("returns no candidate when every step of every branch is refused", () => {
    const refusedEverywhere = {
      probe: (angle: number): number => angle,
      steps: [] as (number | undefined)[],
      refined: [],
      refused: (): boolean => true,
    };
    assert.deepEqual(
      firstHingedSwivelSweptCandidate([refusedEverywhere, refusedEverywhere]),
      { candidate: null, skipped: true },
    );
  });
});
