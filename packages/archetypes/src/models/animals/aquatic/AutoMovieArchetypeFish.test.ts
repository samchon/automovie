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

test("carries the dorsal root on its oval link even when the chain has a single link", () => {
  const sections = [
    { width: 0.02, depth: 0.03 }, { width: 0.04, depth: 0.07 }, { width: 0.03, depth: 0.05 },
  ];
  const fixture = openPartFixture({
    short: AutoMovieArchetypeFish.part({ sections: sections.slice(0, 2), peduncle: 0.12 }),
    bent: AutoMovieArchetypeFish.part({ sections, peduncle: 0.12 }),
  });
  try {
    const root = fixture.port("short", "dorsalRoot").at;
    assert.ok(Math.abs(root[1] - 0.035) < 1e-9 && Math.abs(root[2] + 0.12) < 1e-9);
    const turn = fixture.port("bent", "dorsalRoot", { segment1: 20 }).at;
    assert.ok(Math.abs(turn[0] + 0.06 * Math.sin(Math.PI / 9)) < 1e-9);
    assert.ok(Math.abs(turn[1] - 0.025) < 1e-9);
  } finally {
    fixture.close();
  }
});
