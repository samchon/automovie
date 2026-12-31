import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeCamel } from "./AutoMovieArchetypeCamel";

for (const [cohort, withers] of [["maur4", 1.766], ["maur5", 1.961]] as const)
  test(`the ${cohort} camel carries two measured humps through a change of detail`, () => {
    const input: AutoMovieArchetypeCamel.IParams = {
      cohort,
      mass: 510,
      colors: { coat: "#865427" },
      humps: [
        { radius: 0.09, behind: -0.25 },
        { radius: 0.07, behind: 0.25, rise: 0.04, color: "#ba8741" },
      ],
    };
    const low = AutoMovieArchetypeCamel.create(input, 17);
    assert.deepEqual(AutoMovieArchetypeCamel.create({ ...input, detail: "low" }, 17), low);
    const high = AutoMovieArchetypeCamel.create({ ...input, detail: "high" }, 17);
    const { drawn } = assertArchetypeDetail(low, high);
    assert.ok(drawn.has("head"));
    const { model, reader } = prepareArchetype(high, { tables: ["extent"] });
    assertNear(model.properties!.mass, 510, "whole camel");
    const hump = (name: string, share: number, color: string) => {
      assert.ok(!drawn.has(name), name);
      const parts = model.parts.filter((part) => part.name === name);
      assert.ok(parts.length > 0, name);
      for (const part of parts)
        assert.equal(model.materials.find((m) => m.id === part.material)?.baseColor.hex, color, name);
      const y = archetypeExtent(reader, "y", parts.map((p) => p.id));
      assertNear(y.size, 2 * share * withers, name);
      return (y.low + y.high) / 2;
    };
    const first = hump("hump", 0.09, "#865427");
    const second = hump("hump2", 0.07, "#ba8741");
    assertNear(second - first, 0.04 * withers, "second hump rise");
  });
