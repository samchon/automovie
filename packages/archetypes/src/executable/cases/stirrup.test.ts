import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeMule } from "../../models/animals/domestic/AutoMovieArchetypeMule";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { readArchetypeMeasure } from "./internal/readArchetypeMeasure";

interface IEquine {
  create: (
    params: { stirrupDrop?: number; tack?: "saddle" | "both" },
    seed: number,
  ) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>;
  BANDS: Readonly<Record<string, { minimum: number; maximum: number }>>;
}

/** How far the stirrup's tread stands above the origin, with the leather drop. */
function tread(equine: IEquine, stirrupDrop: number, tack: "saddle" | "both"): number {
  const model: AutoMovieArchetype = requireArchetypeFixture(
    equine.create({ stirrupDrop, tack }, 1),
  );
  return readArchetypeMeasure(model, {
    type: "distance",
    from: { at: {} },
    to: { site: "leftStirrup" },
    along: "y",
  });
}

describe("a stirrup leather", (): void => {
  for (const [name, equine] of [
    ["horse", AutoMovieArchetypeHorse],
    ["mule", AutoMovieArchetypeMule],
  ] as const)
    for (const tack of ["saddle", "both"] as const)
      test(`lowers the ${name}'s tread steadily as the drop grows, in ${tack} tack`, (): void => {
        const { minimum, maximum } = (equine as IEquine).BANDS.stirrupDrop!;
        const drops: number[] = [
          minimum,
          (3 * minimum + maximum) / 4,
          (minimum + maximum) / 2,
          (minimum + 3 * maximum) / 4,
          maximum,
        ];
        const heights: number[] = drops.map((drop: number): number =>
          tread(equine as IEquine, drop, tack),
        );
        heights.slice(1).forEach((lower: number, index: number): void => {
          assert.ok(
            lower < heights[index]!,
            `drop ${drops[index + 1]} puts the tread at ${lower}, not under ${heights[index]}`,
          );
        });
        // The tread follows the leather's drop one for one.
        const step: number = (maximum - minimum) / 4;
        heights.slice(1).forEach((lower: number, index: number): void => {
          assert.ok(
            Math.abs(heights[index]! - lower - step) <= 1e-6,
            `step ${index}: ${heights[index]! - lower} is not ${step}`,
          );
        });
      });
});
