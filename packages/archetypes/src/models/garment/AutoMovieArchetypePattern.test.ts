import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cutGarment } from "../../internal/test/archetypes/cutGarment";
import { AutoMovieArchetypePattern } from "./AutoMovieArchetypePattern";

const BLOCK: AutoMovieArchetypePattern.IBlock & Record<"waist", number> = {
  id: "front",
  waist: 0.336,
  ease: 0.008,
  length: 0.5,
  hem: 0.588,
  allowance: 0,
  grain: { x: 0, y: 1 },
  dart: { intake: 0.044, depth: 0.1 },
};

describe("AutoMovieArchetypePattern", (): void => {
  test("cuts one block's eased waist, dart intake, hem, length and gross area", (): void => {
    const result = cutGarment(AutoMovieArchetypePattern.draft({ file: "src/models/garment/AutoMovieArchetypePattern.test.ts", line: 21, column: 31 }, [BLOCK]));
    assert.ok(result.success, JSON.stringify(result));
    const cut = result.value;
    assert.equal(cut.pattern.panels.length, 1);
    const panel = cut.pattern.panels[0]!;
    assert.equal(panel.id, "front");
    const width: number = BLOCK.waist + BLOCK.ease + BLOCK.dart!.intake;
    assert.ok(nclose(cut.solution["front.width"]!, width, 1e-12));
    assert.ok(nclose(cut.outlines[0]!.grossArea, ((BLOCK.hem + width) / 2) * BLOCK.length, 1e-9));
    assert.equal(cut.pattern.panels[0]!.darts?.length, 1);
    assert.ok(nclose(panel.darts![0]!.apex.y, BLOCK.length - BLOCK.dart!.depth, 1e-12));
  });

  test("adds the cut allowance outside the stitch line", (): void => {
    const width: number = BLOCK.waist + BLOCK.ease;
    const cut = cutGarment(AutoMovieArchetypePattern.draft({ file: "src/models/garment/AutoMovieArchetypePattern.test.ts", line: 36, column: 28 }, [
      { ...BLOCK, hem: width, dart: undefined, allowance: 0.01 },
    ]));
    assert.ok(cut.success, JSON.stringify(cut));
    const expectedWidth: number = width + 2 * 0.01;
    const expectedHeight: number = BLOCK.length + 2 * 0.01;
    assert.ok(nclose(cut.value.outlines[0]!.cutArea, expectedWidth * expectedHeight, 1e-9));
    assert.ok(cut.value.outlines[0]!.cutArea > cut.value.outlines[0]!.grossArea);
  });

  test("refuses a referenced waist without its wearer", (): void => {
    const cut = cutGarment(AutoMovieArchetypePattern.draft({ file: "src/models/garment/AutoMovieArchetypePattern.test.ts", line: 47, column: 28 }, [
      { ...BLOCK, waist: { type: "section", section: "waist", arc: "frontLeft" } },
    ]));
    assert.ok(!cut.success);
    assert.equal(cut.value, null);
    assert.ok(cut.errors.length > 0);
  });

  test("reproduces the same cut for the same blocks", (): void => {
    assert.deepEqual(
      cutGarment(AutoMovieArchetypePattern.draft({ file: "src/models/garment/AutoMovieArchetypePattern.test.ts", line: 57, column: 18 }, [BLOCK])),
      cutGarment(AutoMovieArchetypePattern.draft({ file: "src/models/garment/AutoMovieArchetypePattern.test.ts", line: 58, column: 18 }, [BLOCK])),
    );
  });

  test("refuses an impossible block with its public field", (): void => {
    for (const [change, field] of [
      [{ waist: -0.3 }, "front.waist"],
      [{ ease: -0.5 }, "front.ease"],
      [{ hem: 0 }, "front.hem"],
      [{ length: -0.5 }, "front.length"],
      [{ dart: { intake: 0, depth: 0.1 } }, "front.dart.intake"],
      [{ dart: { intake: 0.02, depth: 0.6 } }, "front.dart.depth"],
    ] satisfies [Partial<AutoMovieArchetypePattern.IBlock>, string][]) {
      const result = cutGarment(AutoMovieArchetypePattern.draft({ file: "src/models/garment/AutoMovieArchetypePattern.test.ts", line: 71, column: 33 }, [{ ...BLOCK, ...change }]));
      assert.ok(!result.success, field);
      assert.ok(
        result.errors.some((error) => error.path.includes(field)),
        `${field}: ${result.errors.map((error) => error.path).join(", ")}`,
      );
    }
  });
});
