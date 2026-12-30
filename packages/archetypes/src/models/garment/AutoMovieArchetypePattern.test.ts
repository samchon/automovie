import { nclose } from "@automovie/config";
import type { IAutoMovieGarmentPanel } from "@automovie/interface";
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
    const result = cutGarment(AutoMovieArchetypePattern.draft(undefined, [BLOCK]));
    assert.ok(result.success, result.success ? "" : JSON.stringify(result));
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
    const cut = cutGarment(AutoMovieArchetypePattern.draft(undefined, [
      { ...BLOCK, hem: width, dart: undefined, allowance: 0.01 },
    ]));
    assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut));
    const expectedWidth: number = width + 2 * 0.01;
    const expectedHeight: number = BLOCK.length + 2 * 0.01;
    assert.ok(nclose(cut.value.outlines[0]!.cutArea, expectedWidth * expectedHeight, 1e-9));
    assert.ok(cut.value.outlines[0]!.cutArea > cut.value.outlines[0]!.grossArea);
  });

  test("keeps grain, ease, dart legs and stitch lines local to each block in either order", () => {
    const back = {
      ...BLOCK, id: "back", waist: 0.32, ease: -0.02, length: 0.42, hem: 0.46,
      grain: { x: 0.6, y: 0.8 }, allowance: 0.012, dart: undefined,
    };
    for (const blocks of [[BLOCK, back], [back, BLOCK]]) {
      const cut = cutGarment(AutoMovieArchetypePattern.draft(undefined, blocks));
      assert.ok(cut.success, cut.success ? "" : JSON.stringify(cut.errors));
      assert.deepEqual(cut.value.pattern.panels.map(({ id }) => id), blocks.map(({ id }) => id));
      for (const block of blocks) {
        const panel: IAutoMovieGarmentPanel = cut.value.pattern.panels.find(({ id }) => id === block.id)!;
        assert.deepEqual(panel.grain, block.grain);
        for (const edge of panel.edges) assert.equal(edge.allowance, block.allowance);
        for (const [id, span, y] of [
          ["hem", block.hem, 0],
          ["waist", block.id === "front" ? 0.388 : 0.3, block.length],
        ] as const) {
          const points = panel.edges.find((edge) => edge.id === id)!.points;
          const half = (id === "hem" ? -span : span) / 2;
          assert.ok(nclose(points[0]!.x, half, 1e-12));
          assert.ok(nclose(points.at(-1)!.x, -half, 1e-12));
          assert.ok(points.every((point) => nclose(point.y, y, 1e-12)));
        }
        if (block.dart === undefined) assert.equal(panel.darts?.length ?? 0, 0);
        else {
          const dart = panel.darts![0]!;
          assert.equal(dart.edge, "waist");
          assert.ok(nclose(dart.from * 0.388, 0.172, 1e-12));
          assert.ok(nclose(dart.to * 0.388, 0.216, 1e-12));
          assert.ok(nclose(dart.apex.x, 0, 1e-12));
          assert.ok(nclose(dart.apex.y, 0.4, 1e-12));
          const waist = panel.edges.find(({ id }) => id === dart.edge)!.points;
          const span = Math.abs(waist[0]!.x - waist.at(-1)!.x);
          assert.ok(nclose(span * (1 - (dart.to - dart.from)), 0.344, 1e-12));
        }
      }
    }
  });

  test("refuses a referenced waist without its wearer", (): void => {
    const cut = cutGarment(AutoMovieArchetypePattern.draft(undefined, [
      { ...BLOCK, waist: { type: "section", section: "waist", arc: "frontLeft" } },
    ]));
    assert.ok(!cut.success);
    assert.equal(cut.value, null);
    assert.ok(cut.errors.length > 0);
  });

  test("reproduces the same cut for the same blocks", (): void => {
    assert.deepEqual(
      cutGarment(AutoMovieArchetypePattern.draft(undefined, [BLOCK])),
      cutGarment(AutoMovieArchetypePattern.draft(undefined, [BLOCK])),
    );
  });

  test("refuses an impossible block with its public field", (): void => {
    for (const [change, field] of [
      [{ waist: -0.3 }, "front.waist"],
      [{ ease: -0.5 }, "front.ease"],
      [{ hem: 0 }, "front.hem"],
      [{ allowance: -0.01 }, "front.allowance"],
      [{ length: -0.5 }, "front.length"],
      [{ dart: { intake: 0, depth: 0.1 } }, "front.dart.intake"],
      [{ dart: { intake: 0.02, depth: 0.6 } }, "front.dart.depth"],
    ] satisfies [Partial<AutoMovieArchetypePattern.IBlock>, string][]) {
      const result = cutGarment(AutoMovieArchetypePattern.draft(undefined, [{ ...BLOCK, ...change }]));
      assert.ok(!result.success, field);
      assert.ok(
        result.errors.some((error) => error.path === `$.${field}`),
        `${field}: ${result.errors.map((error) => error.path).join(", ")}`,
      );
    }
  });
});
