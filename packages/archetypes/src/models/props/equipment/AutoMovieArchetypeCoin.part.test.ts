import assert from "node:assert/strict";
import { test } from "vitest";

import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertDrawnSizes } from "../../../internal/test/equipment-parts/assertDrawnSizes";
import { assertStacks } from "../../../internal/test/equipment-parts/assertStacks";
import { trialBand } from "../../../internal/test/equipment-parts/trialBand";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCoin } from "./AutoMovieArchetypeCoin";

// Between two reeds the edge draws in by up to 1.5 hundredths of the radius.
test.each([
  ["quarterDollar", 0.02426, 0.00175, 0.00567],
  ["oneEuro", 0.02325, 0.00233, 0.0075],
  ["twoEuro", 0.02575, 0.0022, 0.0085],
] as const)("lays the coin %s flat at its issued size and mass", (model, diameter, thickness, kg) =>
  assertObjectPart(AutoMovieArchetypeCoin.part({ model }), {
    kg,
    size: [diameter, thickness, diameter],
    tolerance: 4e-4,
  }));

test("sinks both faces of a coin under its rim", () =>
  readObjects({ coin: AutoMovieArchetypeCoin.part({ thickness: 0.002 }) }, ({ site }) => {
    const [up, down] = [site("coin", "faceObverse"), site("coin", "faceReverse")];
    assertTriple(up.at, [0, 0.0018, 0], "obverse");
    assertTriple(up.out, [0, 1, 0], "obverse looks up");
    assertTriple(down.at, [0, 0.0002, 0], "reverse");
    assertTriple(down.out, [0, -1, 0], "reverse looks down");
  }));

test("stacks one coin on the rim of another", () =>
  assertStacks(AutoMovieArchetypeCoin.part({ model: "oneEuro" }), 0.00233, { site: "faceObverse", under: 0.000233 }));

test("draws the sizes of a coin", () =>
  assertDrawnSizes((drawn) => AutoMovieArchetypeCoin.part(drawn), {
    diameter: { band: trialBand(0.016, 0.04), read: ({ extent }) => extent.max.x - extent.min.x },
    thickness: { band: trialBand(0.0015, 0.003), read: ({ site }) => site("faceObverse")[1] / 0.9 },
  }));

test("weighs coins of the issued sizes nearly as their issuers do", () =>
  readObjects(
    Object.fromEntries(
      Object.entries(AutoMovieArchetypeCoin.STANDARDS).map(([id, { diameter, thickness }]) => [
        id,
        AutoMovieArchetypeCoin.part({ diameter, thickness }),
      ]),
    ),
    ({ weigh }) => {
      for (const [id, { mass }] of Object.entries(AutoMovieArchetypeCoin.STANDARDS)) {
        const read: number = weigh(id).mass;
        assert.ok(Math.abs(read - mass) <= 0.07 * mass, `${id}: ${read} kg`);
      }
    },
  ));

test("strikes a smaller field and a deeper bevel at both edges", () => {
  const coin = AutoMovieArchetypeCoin.part({
    diameter: 0.03, thickness: 0.003,
    build: { face: 0.8, relief: 0.15, edge: { inset: 0.08, height: 0.2 } },
  });
  readObjects({ coin }, ({ site }) => {
    assertTriple(site("coin", "faceReverse").at, [0, 0.00045, 0], "recess below");
    assertTriple(site("coin", "faceObverse").at, [0, 0.00255, 0], "recess above");
  });
  readPartPieces(coin, (extent, points) => {
    const face = extent("face");
    assertTriple([face.x.size, face.y.low, face.y.high], [0.024, 0.00045, 0.00255], "field");
    const rim = points("rim");
    for (const [height, radius] of [
      [0, 0.0138], [0.0006, 0.015], [0.0024, 0.015], [0.003, 0.0138],
    ] as const) {
      const ring = rim.filter(([, y]) => Math.abs(y - height) < 1e-7);
      assert.ok(ring.length > 0, `bevel at ${height}`);
      assert.ok(Math.abs(Math.max(...ring.map(([x, , z]) => Math.hypot(x, z))) - radius) < 1e-7);
    }
  });
});
