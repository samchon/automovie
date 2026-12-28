import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { CHAIN_INPUTS } from "../../../executable/cases/internal/CHAIN_INPUTS";
import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeFish } from "./AutoMovieArchetypeFish";

/** The links between the sections of the fish. */
const LINKS: number = CHAIN_INPUTS.fish.sections.length - 1;

describe("AutoMovieArchetypeFish", (): void => {
  // The ends of the Missouri Department of Conservation's 254 to 381 mm.
  test.each([0.254, 0.381])("is %s m from snout to tail and weighs by FishBase's relation", (stated): void => {
    // FishBase, Oncorhynchus mykiss: W = 0.00933 L^3.03, grams from centimetres.
    const grams: number = 0.00933 * AutoMovieGeometryMath.pow(stated * 100, 3.03);
    const massKg: number = grams / 1000;
    const fish = AutoMovieArchetypeFish.part({
      ...CHAIN_INPUTS.fish,
      length: stated,
      peduncle: 0.21,
      massKg,
    });
    const fixture = openPartFixture({ fish });
    try {
      const extent = fixture.extent("fish");
      const tail = fixture.port("fish", "tailTip").at;
      assert.ok(Math.abs(extent.max.z) <= 1e-9, `snout ${extent.max.z}`);
      assert.ok(Math.abs(tail[2] + stated) <= 1e-9, `tailTip ${tail[2]} vs -${stated}`);
      assert.ok(Math.abs(extent.max.z - extent.min.z - stated) <= 1e-9, `length ${extent.max.z - extent.min.z}`);
      assert.ok(Math.abs(fixture.weigh("fish").mass - massKg) <= 1e-12, "mass");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ fish });
  });

  test("chains equal segment hinges head to tail and beats pectoral fins", (): void => {
    const fish = AutoMovieArchetypeFish.part({
      ...CHAIN_INPUTS.fish,
      length: 0.3,
      peduncle: 0.21,
    });
    const fixture = openPartFixture({ fish });
    try {
      const restTail = fixture.port("fish", "tailTip").at;
      for (let k: number = 1; k < LINKS; ++k) {
        const bent = fixture.port("fish", "tailTip", { [`segment${k}`]: 20 }).at;
        assert.ok(Math.abs(bent[0] - restTail[0]) > 1e-4, `segment${k} deflects tail`);
      }
    } finally {
      fixture.close();
    }
    assertPartDetail(fish, {
      ports: ["tailTip"],
      state: { segment1: 15, leftPectoral: 20, rightPectoral: -20 },
      label: "Fish",
    });
  });
});
