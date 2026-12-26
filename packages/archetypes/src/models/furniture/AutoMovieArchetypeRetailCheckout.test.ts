import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeRetailCheckout } from "./AutoMovieArchetypeRetailCheckout";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const REFERENCE = AutoMovieArchetypeRetailCheckout.REFERENCE;

describe("AutoMovieArchetypeRetailCheckout", (): void => {
  test("builds a barcode scanner from its own layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        kind: "barcodeScanner",
        ...REFERENCE.barcodeScanner,
      }),
    );
    assert.ok(built.success, JSON.stringify(built));
  });

  test("builds a checkout counter from its own layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        kind: "checkoutCounter",
        ...REFERENCE.checkoutCounter,
      }),
    );
    assert.ok(built.success, JSON.stringify(built));
  });

  test("declares the run channel, belt-rib repeats and travelling slat0 pose on the checkout counter", (): void => {
    const { beltLength, beltThickness } = REFERENCE.checkoutCounter;
    const declaration = AutoMovieArchetypeRetailCheckout.create({
      kind: "checkoutCounter",
      ...REFERENCE.checkoutCounter,
    });
    assert.ok(declaration.rig?.channels?.some(({ id, unit }) => id === "run" && unit === "m"));
    assert.equal(declaration.repeats?.[0]?.travels?.by.of, "run");

    const publication = requireArchetypeFixture(compiler.model.compile(declaration));
    const { model } = publication;
    const lap: number = 2 * (beltLength - beltThickness) + Math.PI * beltThickness;
    const expectedCount: number = Math.ceil(lap / 0.1);
    const ribs = model.parts.filter(({ id }) => /^belt-rib-\d+$/.test(id));
    const slats = model.affordances.filter(({ id }) => /^slat\d+$/.test(id));
    assert.equal(ribs.length, expectedCount);
    assert.equal(slats.length, expectedCount);
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["pose"], sites: ["slat0"] }),
    );
    assert.ok(reader.joints.some(({ id, kind }) => id === "band0-z" && kind === "slider"));
    const rest = requireArchetypeFixture(reader.read({ type: "pose", state: {} }));
    const moved = requireArchetypeFixture(reader.read({ type: "pose", state: { run: [0.1] } }));
    const step: number = lap / expectedCount;
    const restSlat = rest.affordances.find(({ id }) => id === "slat0")!.frame.translation;
    const movedSlat = moved.affordances.find(({ id }) => id === "slat0")!.frame.translation;
    const restRib = rest.parts.find(({ id }) => id === "belt-rib-0")!.transform!.translation;
    const movedRib = moved.parts.find(({ id }) => id === "belt-rib-0")!.transform!.translation;
    assert.ok(Math.abs(movedSlat.x - restSlat.x - step) <= 1e-9, `slat0 x moved ${movedSlat.x - restSlat.x}`);
    assert.ok(Math.abs(movedSlat.y - restSlat.y) <= 1e-9, "slat0 y stays level");
    assert.ok(Math.abs(movedRib.x - restRib.x - step) <= 1e-9, `belt-rib-0 x moved ${movedRib.x - restRib.x}`);
  });

  test("reports a negative head width, naming it", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        kind: "barcodeScanner",
        ...REFERENCE.barcodeScanner,
        headWidth: -0.1,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(
      faults.some(({ segments }) => segments.includes("headWidth")),
    );
  });

  test("reports a packing area that leaves the counter", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        kind: "checkoutCounter",
        ...REFERENCE.checkoutCounter,
        packingLength: 3,
      }),
    );
    const faults = requireDrawnFaults(built);
    assert.ok(
      faults.some(
        ({ reason, fix }) =>
          /packing area fit along the counter/.test(reason) &&
          fix.includes("packingLength"),
      ),
      JSON.stringify(built),
    );
  });
});
