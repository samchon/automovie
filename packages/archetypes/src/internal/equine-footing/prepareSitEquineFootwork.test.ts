import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineFootworkPlan } from "./IEquineFootworkPlan";
import { prepareSitEquineFootwork } from "./prepareSitEquineFootwork";

/** A plan that slides a bank from 0 to 10 s, sitting 20 degrees, at 2 m/s. */
const PLAN: IEquineFootworkPlan = {
  backing: new Set<number>(),
  instants: [],
  lateral: [],
  bank: [{ from: 0, to: 10, entry: 1, exit: 1, sit: 20 }],
  scramble: [],
  edges: [],
  distance: (t: number): number => 2 * t,
};

describe("prepareSitEquineFootwork", (): void => {
  test("sits the trunk back by the bank's pitch alone without an edge", (): void => {
    const sit: (t: number) => number = prepareSitEquineFootwork(PLAN);
    assert.equal(sit(5), -20);
    assert.equal(sit(20), 0);
  });

  test("adds an edge's pitch correction at the distance covered", (): void => {
    // The edge 10 m on turns the pitch from 0 to 4 degrees over 1 m each
    // side; halfway, at its own distance, the eased pitch is 2 against the
    // trajectory's 4.
    const sit: (t: number) => number = prepareSitEquineFootwork({
      ...PLAN,
      edges: [{ at: 10, before: 0, after: 4, ahead: 1, behind: 1 }],
    });
    assert.equal(sit(5), -22);
    assert.equal(sit(4.75), -19);
    assert.equal(sit(20), 0);
  });
});
