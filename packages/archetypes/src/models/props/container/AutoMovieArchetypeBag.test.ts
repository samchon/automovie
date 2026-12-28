import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeBag } from "./AutoMovieArchetypeBag";

type Kind = "suitcase" | "briefcase" | "toolbox" | "handbag" | "duffel";

describe("AutoMovieArchetypeBag", (): void => {
  // Stanley STST1-75520 and Longchamp Le Pliage M, metres.
  test.each([
    ["toolbox", 0.482, 0.25, 0.254],
    ["handbag", 0.3, 0.28, 0.2],
  ] as const)("has its maker's sizes: %s", (kind, width, height, depth): void => {
    readObjects({ bag: AutoMovieArchetypeBag.part({ kind }) }, ({ extent, site }) => {
      const bounds = extent("bag");
      assert.ok(Math.abs(bounds.max.x - bounds.min.x - width) <= 1e-9, `x: ${bounds.max.x - bounds.min.x}`);
      assert.ok(Math.abs(bounds.max.z - bounds.min.z - depth) <= 1e-9, `z: ${bounds.max.z - bounds.min.z}`);
      assert.ok(Math.abs(bounds.min.y) <= 1e-9, `base: ${bounds.min.y}`);
      const top = site("bag", "leftHandleFoot").at[1];
      assert.ok(Math.abs(top - height) <= 1e-9, `y: ${top} is not ${height}`);
    });
  });

  test("rejects bags with impossible dimensions or negative mass", (): void => {
    assert.throws(() =>
      readObjects({ bag: AutoMovieArchetypeBag.part({ kind: "suitcase", width: -0.1 }) }, ({ weigh }) =>
        weigh("bag"),
      ),
    );
    assert.throws(() =>
      readObjects({ bag: AutoMovieArchetypeBag.part({ kind: "suitcase", kg: -1 }) }, ({ weigh }) =>
        weigh("bag"),
      ),
    );
  });

  test.each(["suitcase", "briefcase", "toolbox", "duffel"] as const)(
    "raises the 11.5 cm handle 5 cm over the body, framed at the bar: %s",
    (kind: Kind): void => {
      readObjects({ bag: AutoMovieArchetypeBag.part({ kind }) }, ({ compiler, extent, site }) => {
        const affordances = requireArchetypeFixture(
          compiler.model.product(
            { type: "reference", target: "part-model", id: "bag" },
            { type: "affordances" },
          ),
        );
        const handle = affordances.find((entry) => entry.id === "grip")!;
        assert.ok(handle.surface?.type === "line", "span line surface");
        const diameter = AutoMovieArchetypeBag.REFERENCE[kind].handleDiameter!;
        const feetSpan =
          site("bag", "leftHandleFoot").at[0] - site("bag", "rightHandleFoot").at[0];
        assert.ok(Math.abs(feetSpan - 0.115) <= 1e-9, "foot span");
        const clearLength = handle.surface.points[1]!.x - handle.surface.points[0]!.x;
        assert.ok(Math.abs(clearLength - (0.115 - diameter)) <= 1e-9, "clear length");
        const radius = handle.surface.radius ?? 0;
        assert.ok(Math.abs(2 * radius - diameter) <= 1e-9, "bar diameter");
        const middle = handle.frame.translation.y;
        const bodyTop = site("bag", "leftHandleFoot").at[1];
        assert.ok(Math.abs(middle - radius - bodyTop - 0.05) <= 1e-9, "clearance");
        assert.ok(Math.abs(middle + radius - extent("bag").max.y) <= 1e-9, "frame");
      });
    },
  );

  test("tops a handbag's 11.5 cm handle at its authored drop", (): void => {
    readObjects({ bag: AutoMovieArchetypeBag.part({ kind: "handbag" }) }, ({ extent, site }) => {
      const feetSpan =
        site("bag", "leftHandleFoot").at[0] - site("bag", "rightHandleFoot").at[0];
      assert.ok(Math.abs(feetSpan - 0.115) <= 1e-9, "length");
      const drop: number = extent("bag").max.y - site("bag", "leftHandleFoot").at[1];
      assert.ok(
        Math.abs(drop - AutoMovieArchetypeBag.REFERENCE.handbag.handleDrop!) <= 1e-9,
        "drop",
      );
    });
  });

  test("keeps mass, sites and extent across low and high detail with richer geometry", (): void => {
    assertPartDualDetail({
      suitcase: AutoMovieArchetypeBag.part({ kind: "suitcase" }),
      handbag: AutoMovieArchetypeBag.part({ kind: "handbag" }),
    });
  });
});
