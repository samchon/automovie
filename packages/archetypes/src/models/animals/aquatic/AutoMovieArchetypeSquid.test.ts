import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDetail } from "../../../internal/test/archetypes/assertPartDetail";
import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeSquid as Squid } from "./AutoMovieArchetypeSquid";

test("spreads the two fins across the stated span and raises both edges together", () => {
  const fixture = openPartFixture({ squid: Squid.part({ finSpan: 0.18, mantleLength: 0.4 }) });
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
  for (const arms of [1, 3, 5, 6, 7, 8]) {
    const squid = Squid.part({ arms });
    assert.ok(squid.controls?.[`arm${arms}`]);
    assert.equal(squid.rig?.symmetries?.length ?? 0, [1, 5, 7].includes(arms) ? 0 : 1);
  }
});

test("Squid selects a detailed mantle without changing physical parts", () => {
  const squid = Squid.part({ mantleDiameter: 0.07, finBeat: 45 });
  assertPartDualDetail({ squid });
  assertPartDetail(squid, {
    ports: ["base"],
    state: { leftFin: -45, contraction: 1, rightFin: 45 },
    label: "Squid",
  });
});
