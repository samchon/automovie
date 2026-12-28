import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCymbal as Cymbal } from "./AutoMovieArchetypeCymbal";

// Two feet of 9 mm radius stand 216.5 mm to the sides and one 250 mm ahead. The plate of 16 in
// ends 203.2 mm behind, and the bell 22 mm over it.
test("stands the cymbal on its feet and rocks it to both limits", () =>
  assertObjectPart(Cymbal.part(), {
    kg: 3,
    size: [2 * (0.25 * Math.sin(Math.PI / 3) + 0.009), 0.872, 0.259 + 0.2032],
    tolerance: 1e-3,
  }));

test("weighs a cymbal of stated sizes by its matter", () =>
  readObjects({ same: Cymbal.part({ height: 0.85 }), wide: Cymbal.part({ diameter: 0.5 }) }, ({ weigh }) => {
    // The stated height is the reference one, so the matter has to give the reference mass.
    const { mass } = weigh("same");
    assert.ok(Math.abs(mass - 3) <= 0.03, `${mass} kg`);
    assert.ok(weigh("wide").mass > mass + 0.2, "a wider plate weighs more");
  }));

test("rocks the plate of the cymbal with its bell on the felt", () =>
  readObjects({ cymbal: Cymbal.part() }, ({ site }) => {
    assertTriple(site("cymbal", "edge").at, [0, 0.85, -0.2032], "edge level");
    assertTriple(site("cymbal", "bell").at, [0, 0.872, 0], "bell level");
    // It turns about the felt's top at 0.848 m.
    for (const degrees of [12, -12]) {
      const angle: number = (degrees * Math.PI) / 180;
      const [sine, cosine] = [Math.sin(angle), Math.cos(angle)];
      const edge = site("cymbal", "edge", { tilt: degrees });
      assertTriple(
        edge.at,
        [0, 0.848 + 0.002 * cosine - 0.2032 * sine, -0.002 * sine - 0.2032 * cosine],
        `edge at ${degrees}`,
      );
      assertTriple(edge.out, [0, cosine, -sine], `the plate leans at ${degrees}`);
      assertTriple(
        site("cymbal", "bell", { tilt: degrees }).at,
        [0, 0.848 + 0.024 * cosine, -0.024 * sine],
        `bell at ${degrees}`,
      );
    }
  }));
