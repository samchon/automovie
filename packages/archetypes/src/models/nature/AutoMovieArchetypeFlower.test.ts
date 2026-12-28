import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeFlower } from "./AutoMovieArchetypeFlower";

describe("AutoMovieArchetypeFlower", (): void => {
  test("bows the stem along its height through coupled stemBend hinges, carrying the bloom", (): void => {
    const flower = AutoMovieArchetypeFlower.part({ massKg: 0.02 });
    readPart(flower, (part) => {
      assert.ok(Math.abs(part.weigh().mass - 0.02) <= 1e-9, "mass");
      assert.ok(Math.abs(part.follows("stemBend2", "stemBend", 15) - 15) <= 1e-9, "stemBend2 follows");
      assert.ok(Math.abs(part.follows("stemBend3", "stemBend", 15) - 15) <= 1e-9, "stemBend3 follows");
      const before = part.port("bloom").at;
      const after = part.port("bloom", { stemBend: 15 }).at;
      assert.ok(after[2] > before[2] + 1e-3, "bloom leans toward +Z");
      assert.ok(after[1] < before[1] - 1e-4, "bloom lowers as the stem bows");
    });
  });

  test("selects detailed kite leaves without changing physical parts", () => {
    const flower = AutoMovieArchetypeFlower.part();
    assertPartDualDetail({ flower });
    assertPartDetail(flower, {
      ports: ["bloom"],
      state: { stem: -90 },
      label: "Flower(-90)",
    });
    assertPartDetail(flower, {
      ports: ["bloom"],
      state: { stem: 90, stemBend: 30 },
      label: "Flower(+90, bow)",
    });
  });
});
