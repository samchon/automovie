import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertPartDetail } from "../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { readObjects } from "../../internal/test/parts/readObjects";
import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeHalter } from "../animals/equid/AutoMovieArchetypeHalter";
import { AutoMovieArchetypeShrub } from "./AutoMovieArchetypeShrub";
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

test("Retain plant and tack attachment through lean and reflection", () => {
  readObjects({ halter: AutoMovieArchetypeHalter.part({ radius: 0.12, strapThickness: 0.006 }) }, ({ site }) => {
    const closed = site("halter", "grip").at;
    const open = site("halter", "grip", { open: 90 }).at;
    assert.ok(Math.abs(closed[2] + 0.126) < 1e-9);
    assert.ok(Math.abs(open[0] + 0.129) < 1e-9);
    assert.ok(Math.abs(open[2] + 0.249) < 1e-9);
  });
  readPart(AutoMovieArchetypeShrub.part({ form: { stems: 3 } }), (shrub) => {
    const other = shrub.port("stem1Heart").at;
    const forward = shrub.port("stem0Heart", { stem0: 90 }).at;
    const back = shrub.port("stem0Heart", { stem0: -90 }).at;
    assert.ok(forward[2] > back[2]);
    assert.ok(Math.abs(forward[1] + back[1]) < 1e-9);
    assert.deepEqual(shrub.port("stem1Heart", { stem0: 90 }).at, other);
  });
});
