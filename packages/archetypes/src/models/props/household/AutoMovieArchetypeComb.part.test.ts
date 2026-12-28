import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeComb as Comb } from "./AutoMovieArchetypeComb";

test("stands a comb on its teeth and is held at its spine", () => {
  assertObjectPart(Comb.part(), { kg: 0.015, size: [0.0035, 0.026, 0.133] });
  readObjects({ comb: Comb.part() }, ({ site }) => {
    const face = site("comb", "face");
    assertTriple(face.at, [0, 0, 0.0665], "ends of the teeth");
    assertTriple(face.out, [0, -1, 0], "toward the hair");
    assertTriple(face.along, [0, 0, 1], "along the comb");
    // The teeth take 0.6 of the 26 mm.
    assertTriple(site("comb", "grip").at, [0.00175, 0.0156 + 0.0052, 0.0665], "spine");
  });
});

test("weighs a comb without the gaps between its teeth", () =>
  readObjects(
    {
      coarse: Comb.part({
        length: 0.1,
        width: 0.03,
        thickness: 0.004,
        teeth: 10,
        toothGap: 1,
        toothHeight: 0.02,
        toothThickness: 0.002,
      }),
    },
    ({ weigh }) => {
      const spine: number = 0.004 * 0.01 * 0.1;
      const teeth: number = (0.002 * 0.02 * 0.1 * 10) / 19;
      assert.ok(Math.abs(weigh("coarse").mass - 925 * (spine + teeth)) <= 1e-9);
    },
  ));
