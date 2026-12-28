import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeWateringCan as WateringCan } from "./AutoMovieArchetypeWateringCan";

test("raises a can's spout from its foot to the rose", () => {
  assertObjectPart(WateringCan.part(), { kg: 0.55 });
  readObjects({ can: WateringCan.part() }, ({ site }) => {
    // From 5 cm up the 10 cm radius, 20 cm up and 22 cm forward.
    const mouth = site("can", "mouth");
    assertTriple(mouth.at, [0, 0.25, 0.32], "end of the spout");
    const length: number = Math.hypot(0.2, 0.22);
    assertTriple(mouth.out, [0, 0.2 / length, 0.22 / length], "way of the water");
    const rose = site("can", "roseHead").at;
    assertTriple(
      rose,
      [0, 0.25 + (0.035 * 0.2) / length, 0.32 + (0.035 * 0.22) / length],
      "face of the rose",
    );
    // A full can does not run out: its spout ends above its cover.
    assert.ok(mouth.at[1] > site("can", "fillMouth").at[1]);
  });
});

test("weighs a can of another size by its walls and carries it at both handles", () =>
  readObjects(
    { plastic: WateringCan.part({ bodyHeight: 0.24 }), steel: WateringCan.part({ bodyHeight: 0.24, matter: "steel" }) },
    ({ site, weigh }) => {
      assert.ok(Math.abs(weigh("steel").mass / weigh("plastic").mass - 7850 / 925) <= 1e-9);
      // 8 cm over the cover and 6 cm behind the body, both to the axis of the bar.
      assertTriple(site("steel", "topGrip").at, [0, 0.32, 0], "top");
      assertTriple(site("steel", "rearGrip").at, [0, 0.115, -0.16], "rear");
    },
  ));

test("pours water from the rose holes by the pouring channel", () => {
  const part = WateringCan.part({
    stream: { flow: 0.0001, speed: 0.5, falls: 0.3, color: "#4da6ff" },
  });
  assert.ok("pouring" in (part.controls ?? {}), "exposes pouring channel control");
  assert.equal(part.outputs?.length, WateringCan.BUILD.rows * WateringCan.BUILD.rows);
  assertObjectPart(part, { kg: 0.55 });
});
