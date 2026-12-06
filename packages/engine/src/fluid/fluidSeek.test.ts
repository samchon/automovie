import type { IAutoMovieFluidDomain } from "@automovie/interface";

import { flatBasin } from "../../../../tooling/test-runner/src/support/motions/flatBasin";
import { assert, describe, it } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFluid } from "./AutoMovieEngineFluid";

/** A disturbed 6 x 4 basin with a live jet, return and drag, capped at step 64. */
function seekable(): IAutoMovieFluidDomain {
  const depth: number[] = new Array<number>(24).fill(0.25);
  depth[9] = 0.5;
  return flatBasin({
    columns: 6,
    rows: 4,
    depth: 0.25,
    overrides: {
      id: "seekable",
      depth,
      solver: { fixedStepDuration: 0.015625, gravity: 8, drag: 0.5, dryDepth: 0, referenceDepth: 0.5, maxSteps: 64 },
      sources: [{ id: "jet", column: 1, row: 1, flowRate: 0.05, start: 0, end: null }],
      drains: [{ id: "return", column: 4, row: 2, flowRate: 0.02, sillLevel: 0.1, start: 0, end: null }],
    },
  });
}

/** The digest of a domain's state at an absolute step. */
function digestAt(domain: IAutoMovieFluidDomain, step: number): string {
  return AutoMovieEngineFluid.fluidStateDigest(AutoMovieEngineFluid.simulateFluidDomain(domain, step));
}

describe("AutoMovieEngineFluid absolute seek", () => {
  it("returns the same state for a step regardless of earlier requests and repeats bit-exactly", () => {
    const domain = seekable();
    const ascending: string[] = Array.from({ length: 17 }, (_, step: number): string => digestAt(domain, step));
    assert.equal(new Set(ascending).size, ascending.length, "every step moves the state");
    for (const step of [13, 0, 7, 16, 2, 11, 4, 9, 15, 1, 6, 12, 3, 10, 5, 8, 14])
      assert.equal(digestAt(domain, step), ascending[step]);
    const once = AutoMovieEngineFluid.simulateFluidDomain(domain, 40);
    const twice = AutoMovieEngineFluid.simulateFluidDomain(domain, 40);
    assert.deepEqual(once, twice);
  });

  it("snaps a shot second down to its fixed step and holds negative time at zero", () => {
    const domain = seekable();
    const dt: number = domain.solver.fixedStepDuration;
    assert.deepEqual(
      [dt * 9.75, dt * 10, -5, 0].map((t: number): number => AutoMovieEngineFluid.sampleFluidDomain(domain, t).step),
      [9, 10, 0, 0],
    );
    assert.equal(
      AutoMovieEngineFluid.fluidStateDigest(AutoMovieEngineFluid.sampleFluidDomain(domain, dt * 9.75)),
      digestAt(domain, 9),
    );
  });

  it("refuses a fractional, negative or over-budget step and admits the budget itself", () => {
    const domain = seekable();
    for (const [step, fragment] of [
      [1.5, "non-negative integer"],
      [-1, "non-negative integer"],
      [65, "budget stops at 64"],
    ] as const)
      assert.throws(
        () => AutoMovieEngineFluid.simulateFluidDomain(domain, step),
        (error: unknown): boolean =>
          error instanceof Error && error.message.includes("seekable") && error.message.includes(fragment),
      );
    assert.equal(AutoMovieEngineFluid.simulateFluidDomain(domain, 64).step, 64);
  });
});
