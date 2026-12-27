import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { assertDrawnBounds } from "../../internal/test/archetypes/assertDrawnBounds";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeShowcase } from "./AutoMovieArchetypeShowcase";

for (const [model, length, height, depth, shelfDepth, shelves] of [
  ["PW/SC482", 1.2192, 0.9652, 0.508, 0.35, 2],
  ["PW/SC702", 1.778, 1.12, 0.6, 0.48, 4],
] as const)
  test(`the ${model} showcase leaves every glass shelf behind the front and ahead of both moving panes`, () => {
    const half = length / 2 - 0.025;
    const params = { model, height, depth, shelfDepth, shelves };
    const plain = prepareArchetype(AutoMovieArchetypeShowcase.create(params));
    // The catalogue gives inches. A separately rounded metre literal can exceed the closed interval.
    const travel = plain.reader.joints.find(({ id }) => id === "leftDoor")?.axes[0]?.range?.[1];
    assert.ok(travel !== undefined);
    assertNear(travel, half - 0.025, "full travel");
    const detail = assertDetailSelection((options) => AutoMovieArchetypeShowcase.create({
      ...params, ...options,
    }), "shelf", [{ leftDoor: [travel] }, { rightDoor: [travel] }]);
    const front = depth / 2;
    const inside = front - 0.006;
    const { site, reader } = prepareArchetype(detail.high);
    assertDrawnBounds(detail, "top", [-length / 2, height - 0.006, -front], [length / 2, height, front]);
    assertDrawnBounds(detail, "front", [-half, 0.1, inside], [half, height - 0.006, front]);
    assert.equal([...detail.drawn].filter((name) => name.startsWith("shelf-")).length, shelves);
    for (let i = 1; i <= shelves; ++i) {
      const y = 0.1 + i * (height - 0.106) / (shelves + 1);
      assertDrawnBounds(detail, `shelf-${i}`, [-half, y - 0.003, inside - shelfDepth], [half, y + 0.003, inside]);
      const surface = site(`shelf${i}`);
      assertNear(surface.y, y + 0.003, "display height");
      assertNear(surface.z, inside - shelfDepth / 2, "usable depth centre");
    }
    for (const [pane, pull, joint, sign] of [
      ["door-left", "leftPull", "leftDoor", 1], ["door-right", "rightPull", "rightDoor", -1],
    ] as const) {
      for (const product of [plain.reader, reader]) {
        assert.deepEqual(product.joints.find(({ id }) => id === joint)?.axes[0]?.range, [0, travel]);
        const past: ReturnType<typeof product.read> = product.read({
          type: "pose", state: { [joint]: [AutoMovieGeometryMath.adjacentFloat64(travel, true)] },
        });
        assert.ok(!past.success);
        assert.deepEqual(past.errors.map(({ kind }) => kind), ["range"]);
      }
      const { base, detailed } = detail.extent(pane);
      assert.deepEqual(detailed, base);
      assert.ok(detailed[5]! < inside - shelfDepth);
      assertNear(site(pull).x, sign * (half - 0.04), "finger slot");
      assertNear(site(pull, { [joint]: [travel] }).x, sign * (half - 0.04 - travel), "open slot");
    }
  });
