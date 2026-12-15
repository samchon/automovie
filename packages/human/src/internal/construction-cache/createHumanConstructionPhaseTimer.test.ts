import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IHumanConstructionProfile } from "../construction-profile/IHumanConstructionProfile";
import { createHumanConstructionPhaseTimer } from "./createHumanConstructionPhaseTimer";
import { createHumanConstructionProfile } from "../construction-profile/createHumanConstructionProfile";

describe("createHumanConstructionPhaseTimer", (): void => {
  test("invokes callbacks directly with zero clock reads when profile is omitted", (): void => {
    let clockReads: number = 0;
    const timer: ReturnType<typeof createHumanConstructionPhaseTimer> =
      createHumanConstructionPhaseTimer(undefined, (): number => {
        ++clockReads;
        return 0;
      });
    const result: number = timer.measure("outer", (): number =>
      timer.measure("inner", (): number => 42),
    );
    assert.equal(result, 42);
    assert.equal(clockReads, 0);
  });

  test("records non-overlapping exclusive durations and call counts across nested phases", (): void => {
    const profile: IHumanConstructionProfile = createHumanConstructionProfile();
    let clock: number = 100;
    const advance: (ms: number) => void = (ms: number): void => {
      clock += ms;
    };
    const timer: ReturnType<typeof createHumanConstructionPhaseTimer> =
      createHumanConstructionPhaseTimer(profile, (): number => clock);

    const output: string = timer.measure("outer", (): string => {
      advance(5);
      timer.measure("childA", (): void => {
        advance(12);
      });
      advance(3);
      timer.measure("childB", (): void => {
        advance(4);
        timer.measure("childA", (): void => {
          advance(6);
        });
        advance(2);
      });
      advance(8);
      return "done";
    });

    assert.equal(output, "done");
    // outer total = 40 ms, children = 12 + (4 + 6 + 2) = 24 ms -> outer exclusive = 16 ms.
    assert.deepEqual(profile.phases.outer, { exclusiveMs: 16, calls: 1 });
    // childA called twice: 12 ms + 6 ms = 18 ms.
    assert.deepEqual(profile.phases.childA, { exclusiveMs: 18, calls: 2 });
    // childB total = 12 ms, nested childA = 6 ms -> childB exclusive = 6 ms.
    assert.deepEqual(profile.phases.childB, { exclusiveMs: 6, calls: 1 });
    const exclusiveSum: number = Object.values(profile.phases).reduce(
      (sum: number, entry: { readonly exclusiveMs: number }): number =>
        sum + entry.exclusiveMs,
      0,
    );
    assert.equal(exclusiveSum, 40);
  });

  test("unwinds the phase stack cleanly when a nested phase throws", (): void => {
    const profile: IHumanConstructionProfile = createHumanConstructionProfile();
    let clock: number = 0;
    const timer: ReturnType<typeof createHumanConstructionPhaseTimer> =
      createHumanConstructionPhaseTimer(profile, (): number => clock);

    assert.throws(
      (): void =>
        timer.measure("outer", (): void => {
          clock += 3;
          timer.measure("failing", (): void => {
            clock += 7;
            throw new Error("synthetic failure");
          });
        }),
      /synthetic failure/,
    );

    assert.deepEqual(profile.phases.failing, { exclusiveMs: 7, calls: 1 });
    assert.deepEqual(profile.phases.outer, { exclusiveMs: 3, calls: 1 });

    // Subsequent measurements after a throw start from an empty stack.
    timer.measure("after", (): void => {
      clock += 9;
    });
    assert.deepEqual(profile.phases.after, { exclusiveMs: 9, calls: 1 });
  });
});
