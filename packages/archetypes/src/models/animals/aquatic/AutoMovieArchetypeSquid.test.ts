import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeSquid } from "./AutoMovieArchetypeSquid";

test("spreads the two fins across the stated span and raises both edges together", () => {
  const fixture = openPartFixture({ squid: AutoMovieArchetypeSquid.part({ finSpan: 0.18, mantleLength: 0.4 }) });
  try {
    const { min, max } = fixture.extent("squid");
    assert.ok(Math.abs(min.x + 0.09) < 1e-6 && Math.abs(max.x - 0.09) < 1e-6,
      `fin edges at ${min.x} and ${max.x}`);
    for (const [side, sign] of [["left", 1], ["right", -1]] as const) {
      const fin = `${side}Fin`;
      for (const beat of [-30, 0, 30]) {
        const angle = beat * Math.PI / 180;
        assertTriple(fixture.port("squid", `${fin}Tip`, { [fin]: beat }).at,
          [sign * 0.09 * Math.cos(angle), 0.09 * Math.sin(angle), 0.3], fin);
      }
    }
  } finally {
    fixture.close();
  }
});

test("publishes a mirror only for an arm layout without an unmatched arm off centre", () => {
  for (const arms of [1, 3, 5, 6, 7, 8, 9, 10]) {
    const squid = AutoMovieArchetypeSquid.part({ arms });
    const fixture = openPartFixture({ squid });
    try {
      const arm = "arm" + arms;
      const rest = fixture.port("squid", arm + "Tip");
      const bent = fixture.port("squid", arm + "Tip", { [arm]: 30 });
      assert.notDeepEqual(bent.at, rest.at);
      const rig = requireArchetypeFixture(fixture.compiler.model.product(
        { type: "reference", target: "part-model", id: "squid" }, { type: "statedRig" },
      ));
      assert.equal(rig?.symmetries?.length ?? 0, [1, 3, 5, 7, 9].includes(arms) ? 0 : 1);
    } finally {
      fixture.close();
    }
  }
});

test("Squid selects a detailed mantle without changing physical parts", () => {
  const squid = AutoMovieArchetypeSquid.part({ mantleDiameter: 0.07, finBeat: 45 });
  assertPartDualDetail({ squid });
  assertPartDetail(squid, {
    ports: ["base"],
    state: { leftFin: -45, contraction: 1, rightFin: 45 },
    label: "Squid",
  });
});
