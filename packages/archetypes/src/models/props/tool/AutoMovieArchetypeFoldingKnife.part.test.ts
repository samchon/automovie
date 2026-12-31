import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeFoldingKnife } from "./AutoMovieArchetypeFoldingKnife";

test("folds a knife shut into its handle", () =>
  // A stud of 6 mm stands 1.8 mm out of either side of the 12 mm handle.
  assertObjectPart(AutoMovieArchetypeFoldingKnife.part({ studRadius: 0.003, kg: 0.1 }), {
    kg: 0.1,
    size: [0.0156, 0.022, 3 * 0.0254 + 0.025],
    foot: -0.011,
  }));

test("turns the blade with its stud half round to its open point", () => {
  const own = { blade: 0.09, handle: 0.115, setback: 0.01, stud: 0.015, bladeWidth: 0.016 } as const;
  readObjects(
    { knife: AutoMovieArchetypeFoldingKnife.part({ ...own, studRadius: 0.002 }), reference: AutoMovieArchetypeFoldingKnife.part() },
    ({ site, weigh }) => {
      const { mass } = weigh("reference");
      assert.ok(Math.abs(mass - 0.09) <= 1e-9, `${mass} kg`);
      const read = (name: string, values: Readonly<Record<string, number>>) =>
        site("knife", name, values).at;
      const pivot: number = 0.105;
      assertTriple(read("tip", {}), [0, 0, pivot - 0.09], "shut");
      assertTriple(read("tip", { blade: 90 }), [0, 0.09, pivot], "half way");
      assertTriple(read("tip", { blade: 180 }), [0, 0, pivot + 0.09], "open");
      assertTriple(read("tip", { blade: 180, lockRelease: 1 }), [0, 0, pivot + 0.09], "freed");
      assertTriple(read("studPush", {}), [0, 0.01, pivot - 0.015], "stud");
      assertTriple(read("studPush", { stud: 0.001 }), [0, 0.009, pivot - 0.015], "pressed");
      assertTriple(read("studPush", { blade: 180 }), [0, -0.01, pivot + 0.015], "turned stud");
      assertTriple(read("grip", { blade: 180 }), [0, -0.011, 0.0575], "handle");
    },
  );
});
