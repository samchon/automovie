import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { spanArchetypeParts } from "../../executable/cases/internal/spanArchetypeParts";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeArmour } from "./AutoMovieArchetypeArmour";

const BODY: Partial<IAutoMovieBodyMeasure> = {
  headRadius: 0.1,
  chestBreadth: 0.34,
  chestDepth: 0.24,
  shoulderHeight: 1.45,
  waistHeight: 1.05,
  forearmRadius: 0.04,
  hand: 0.19,
  forearm: 0.27,
  shankRadius: 0.05,
  shank: 0.42,
};

function near(got: number, wanted: number, label: string): void {
  assert.ok(Math.abs(got - wanted) <= 1e-9, `${label}: ${got}, ${wanted} expected`);
}

/**
 * Half the least width of the piece across the horizontal plane, over a turn
 * of directions a quarter degree apart: the radius of the circle its outer
 * faces touch, whether round or faceted.
 */
function inscribed(piece: AutoMovieArchetype): number {
  let least: number = Infinity;
  for (let step: number = 0; step < 720; ++step) {
    const angle: number = (step * Math.PI) / 720;
    const [low, high] = spanArchetypeParts(piece, null, { x: Math.cos(angle), y: 0, z: Math.sin(angle) });
    least = Math.min(least, (high - low) / 2);
  }
  return least;
}

function size(piece: AutoMovieArchetype): { x: number; y: number; z: number } {
  return {
    x: archetypeExtent(piece, "x").size,
    y: archetypeExtent(piece, "y").size,
    z: archetypeExtent(piece, "z").size,
  };
}

describe("AutoMovieArchetypeArmour fit", (): void => {
  test("keeps an unfitted cuirass at its Met record's envelope and weight", (): void => {
    // Metropolitan Museum 22359: 36.2 cm high, 30.5 cm wide and deep, 4.536 kg.
    const piece = requireArchetypeFixture(
      AutoMovieArchetypeArmour.create({ kind: "cuirass", model: "met22359", thickness: 0.002 }),
    );
    const { x, y, z } = size(piece);
    near(x, 0.305, "width");
    near(y, 0.362, "height");
    near(z, 0.305, "depth");
    near(piece.body.mass, 4.536, "mass");
  });

  test("fits a closed helmet round the head by its three-quarter-inch pad and its plate", (): void => {
    // US Army: a helmet's pad is three quarters of an inch.
    const ball: number = 0.1 + 0.75 * AutoMovieArchetypeUnits.INCH + 0.002;
    const piece = requireArchetypeFixture(
      AutoMovieArchetypeArmour.create({ kind: "closedHelmet", model: "met23232", thickness: 0.002, measure: BODY }),
    );
    near(piece.dimensions.width!, 2 * ball, "width fitted to");
    near(piece.dimensions.depth!, 2 * ball, "depth fitted to");
    assert.ok(inscribed(piece) >= ball, `the plate lies outside the padded head: ${inscribed(piece)}`);
  });

  test("fits a cuirass across the chest by its plate and from waist to shoulders", (): void => {
    const { x, y, z } = size(
      requireArchetypeFixture(
        AutoMovieArchetypeArmour.create({ kind: "cuirass", model: "met22359", thickness: 0.002, measure: BODY }),
      ),
    );
    near(x, 0.34 + 2 * 0.002, "across the chest");
    near(y, 1.45 - 1.05, "waist to shoulders");
    near(z, 0.24 + 2 * 0.002, "through the chest");
  });

  test("fits a vambrace and a greave round their limb by the plate and along the covered length", (): void => {
    for (const [kind, radius, length] of [
      ["vambrace", 0.04, 0.27],
      ["greave", 0.05, 0.42],
    ] as const) {
      const piece = requireArchetypeFixture(AutoMovieArchetypeArmour.create({ kind, thickness: 0.0015, measure: BODY }));
      assert.ok(Math.abs(inscribed(piece) - (radius + 0.0015)) <= 1e-5, `${kind} round the limb: ${inscribed(piece)}`);
      near(size(piece).y, length, `${kind} length`);
    }
  });

  test("walls a mail shirt equally outside the fitted chest and keeps its record's length", (): void => {
    // Metropolitan Museum 34324: 91.5 cm long.
    const { x, y, z } = size(
      requireArchetypeFixture(AutoMovieArchetypeArmour.create({ kind: "mail", model: "met34324", measure: BODY })),
    );
    near(y, 0.915, "length");
    assert.ok(x > 0.34, `the mail lies outside the chest: ${x}`);
    near(x - 0.34, z - 0.24, "one wall all round");
  });
});
