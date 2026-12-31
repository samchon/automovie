import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeShrub } from "../../templates/nature/AutoMovieArchetypeShrub";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { asPartCase } from "./internal/asPartCase";

/** A crown must cover both extreme dimensions and the specimen drawn at seed 2. */
describe("a shrub", (): void => {
  const inputs: [string, Record<string, number> | undefined, number][] = [
    ["drawn at seed 2", undefined, 2],
    ["6.096 m tall", { height: 6.096 }, 1],
    ["4.572 m wide", { width: 4.572 }, 1],
  ];
  for (const [name, params, seed] of inputs)
    test(`stands when ${name}`, (): void => {
      const built = archetypeFamilyCompiler.model.compile(
        asPartCase("case", AutoMovieArchetypeShrub.part({ ...params }), { seed }),
      );
      assert.ok(
        built.success,
        built.success
          ? ""
          : built.errors
              .map(({ path, reason }) => `${path}: ${reason}`)
              .join("; "),
      );
      const { reader } = prepareArchetype(AutoMovieArchetypeShrub.part({ ...params }), {
        tables: ["extent"], sites: [],
      });
      for (const axis of ["x", "y", "z"] as const) {
        const extent = archetypeExtent(reader, axis).size;
        assert.ok(Number.isFinite(extent) && extent > 0, `${name}: ${axis} extent ${extent}`);
      }
    });
});
