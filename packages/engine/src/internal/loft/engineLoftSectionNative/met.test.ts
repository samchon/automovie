import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieViewChain } from "@automovie/interface";

import { met } from "./met";

describe("met", () => {
  test("returns the reader's reading at the phase", () => {
    const reading = { point: [1, 0] } as unknown as IAutoMovieViewChain.IReading;
    const phases: number[] = [];
    assert.equal(
      met((phi: number): IAutoMovieViewChain.IReading => {
        phases.push(phi);
        return reading;
      }, 0.75),
      reading,
    );
    assert.deepEqual(phases, [0.75]);
  });

  test("refuses a phase the chain does not admit", () => {
    assert.throws(() => met((): null => null, 1), /no admitted phase reading/);
  });
});
