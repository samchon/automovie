import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeShrub } from "../../models/nature/AutoMovieArchetypeShrub";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";

const location = {
  file: "src/executable/cases/shrub.test.ts",
  line: 7,
  column: 18,
} as const;

/**
 * A shrub of any height and width its bands allow stands: the crown's cover
 * never reports an input the SDK admits. The three inputs are those that once
 * reported it: the drawn one at seed 2, a height of 6.096 m and a width of
 * 4.572 m.
 */
describe("a shrub", (): void => {
  const inputs: [string, Record<string, number> | undefined, number][] = [
    ["drawn at seed 2", undefined, 2],
    ["6.096 m tall", { height: 6.096 }, 1],
    ["4.572 m wide", { width: 4.572 }, 1],
  ];
  for (const [name, params, seed] of inputs)
    test(`stands when ${name}`, (): void => {
      const built = compiler.model.compile(
        AutoMovieArchetypeShrub.create({ location, ...params }, seed),
      );
      assert.ok(
        built.success,
        built.success
          ? ""
          : built.errors
              .map(({ path, reason }) => `${path}: ${reason}`)
              .join("; "),
      );
    });
});
