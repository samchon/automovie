import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeScenicBasket } from "./AutoMovieArchetypeScenicBasket";

test.each([
  [{}, 1, 0.4],
  [{ piece: "open", kg: 0.8 }, 0.8, 0.86 * 0.4],
  [{ piece: "lid", kg: 0.2 }, 0.2, 0.14 * 0.4],
  [{ kind: "woodenFishBasket", kg: 1.1 }, 1.1, 0.4],
] as const)("stands a basket of %j at its height and mass", (params, kg, height) =>
  assertObjectPart(AutoMovieArchetypeScenicBasket.part(params), { kg, size: [undefined, height, undefined] }),
);

test("lifts the lid off and meets it again as its own piece", () =>
  readObjects(
    {
      whole: AutoMovieArchetypeScenicBasket.part(),
      open: AutoMovieArchetypeScenicBasket.part({ piece: "open" }),
      lid: AutoMovieArchetypeScenicBasket.part({ piece: "lid" }),
    },
    ({ site, weigh }) => {
      assertTriple(site("whole", "top").at, [0, 0.4, 0], "shut");
      assertTriple(site("whole", "top", { lid: 0.1 }).at, [0, 0.5, 0], "lifted a quarter");
      assertTriple(site("whole", "edge", { lid: 0.1 }).at, [0, 0.344, 0], "rim");
      // The two pieces stand apart as they stand together.
      const { at } = site("open", "edge");
      assertTriple(at, [0, 0.344, 0], "open rim");
      assertTriple(site("lid", "seat").at, [0, 0, 0], "seat");
      assert.ok(Math.abs(at[1] + site("lid", "top").at[1] - 0.4) <= 1e-9);
      assert.ok(weigh("lid").mass < weigh("open").mass);
    },
  ));
