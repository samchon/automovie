import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeBandSweep } from "./archetypeBandSweep";

describe("archetypeBandSweep.verify", (): void => {
  test("verifies every distinct discrete outcome in full geometry", (): void => {
    const producedSeeds: number[] = [];
    const findings: string[] = archetypeBandSweep.verify(
      [
        {
          name: "discrete height",
          minimum: 1,
          maximum: 3,
          source: "test",
          drawn: (d: number): number => d,
          measure: (p: number): number => p,
        },
      ],
      {
        draw: (seed: number): number => (seed === 173 ? 3 : seed % 2 === 0 ? 1 : 2),
        produce: (seed: number): number => {
          producedSeeds.push(seed);
          return seed === 173 ? 3 : seed % 2 === 0 ? 1 : 2;
        },
      },
    );
    assert.deepEqual(findings, []);
    assert.ok(producedSeeds.includes(173), "rare discrete outcome at seed 173 is produced");
  });

  test("catches produced geometry drift that occurs only at the continuous band extremum", (): void => {
    const findings: string[] = archetypeBandSweep.verify(
      [
        {
          name: "clamped length",
          minimum: 0,
          maximum: 1,
          source: "test",
          drawn: (d: number): number => d,
          measure: (p: number): number => p,
        },
      ],
      {
        draw: (seed: number): number => seed / (archetypeBandSweep.SEEDS - 1),
        // Seeds 0, 1, 2 match drawn, but produced geometry clamps above 0.5!
        produce: (seed: number): number =>
          Math.min(0.5, seed / (archetypeBandSweep.SEEDS - 1)),
      },
    );
    assert.ok(findings.length > 0, "extreme-seed clamp is caught");
    assert.ok(findings.some((line) => line.includes("clamped length")));
  });
});
