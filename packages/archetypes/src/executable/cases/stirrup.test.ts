import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeMule } from "../../models/animals/domestic/AutoMovieArchetypeMule";
import { AutoMovieArchetypeHorse } from "../../models/animals/equine/AutoMovieArchetypeHorse";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { EQUID_INPUTS } from "./internal/EQUID_INPUTS";
import { readArchetypeMeasure } from "./internal/readArchetypeMeasure";

/** How far the stirrup's tread stands above the origin, with the leather drop. */
function tread(
  name: "horse" | "mule",
  stirrupDrop: number,
  tack: "saddle" | "both",
): number {
  const declaration =
    name === "horse"
      ? AutoMovieArchetypeHorse.create(
          {
            ...EQUID_INPUTS.horse,
            ...EQUID_INPUTS.equipment[tack],
            stirrupDrop,
          },
          1,
        )
      : AutoMovieArchetypeMule.create(
          {
            ...EQUID_INPUTS.mule,
            ...EQUID_INPUTS.equipment[tack],
            stirrupDrop,
          },
          1,
        );
  const publication = requireArchetypeFixture(
    compiler.model.compile(declaration),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["distance"],
      sites: ["leftStirrup"],
    }),
  );
  return readArchetypeMeasure(
    { compiler, publication, reader, state: {}, faulty: false },
    {
      type: "distance",
      from: { at: {} },
      to: { site: "leftStirrup" },
      along: "y",
    },
  );
}

describe("a stirrup leather", (): void => {
  const minimum: number = 0.55;
  const maximum: number = 0.75;
  for (const name of ["horse", "mule"] as const)
    for (const tack of ["saddle", "both"] as const)
      test(`lowers the ${name}'s tread steadily as the drop grows, in ${tack} tack`, (): void => {
        const drops: number[] = [
          minimum,
          (3 * minimum + maximum) / 4,
          (minimum + maximum) / 2,
          (minimum + 3 * maximum) / 4,
          maximum,
        ];
        const heights: number[] = drops.map((drop: number): number =>
          tread(name, drop, tack),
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
