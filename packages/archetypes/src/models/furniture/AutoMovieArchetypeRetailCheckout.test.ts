import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeRetailCheckout } from "./AutoMovieArchetypeRetailCheckout";

const REFERENCE = AutoMovieArchetypeRetailCheckout.REFERENCE;

describe("AutoMovieArchetypeRetailCheckout", (): void => {
  test("builds a barcode scanner from its own layout", (): void => {
    readPart(
      AutoMovieArchetypeRetailCheckout.part({
        kind: "barcodeScanner",
        ...REFERENCE.barcodeScanner,
      }),
      (scanner) => {
        assert.ok(scanner.weigh().mass > 0);
        assert.ok(scanner.sites().includes("scanWindow"));
      },
    );
  });

  test("builds a checkout counter from its own layout", (): void => {
    readPart(
      AutoMovieArchetypeRetailCheckout.part({
        kind: "checkoutCounter",
        ...REFERENCE.checkoutCounter,
      }),
      (counter) => {
        assert.ok(counter.weigh().mass > 0);
        assert.ok(counter.sites().includes("belt"));
      },
    );
  });

  test("declares the run control, belt-rib repeats and travelling slat0 pose on the checkout counter", (): void => {
    const fixture = openPartFixture({
      counter: AutoMovieArchetypeRetailCheckout.part({
        kind: "checkoutCounter",
        ...REFERENCE.checkoutCounter,
      }),
    });
    try {
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "counter" },
          { type: "scene" },
        ),
      );
      const ribs = scene.parts.filter(({ id }) => id.includes("beltCourse:rib["));
      assert.ok(ribs.length >= 20, `expected oval belt ribs, got ${ribs.length}`);
      const restSlat = fixture.port("counter", "slat0").at;
      const movedSlat = fixture.port("counter", "slat0", { run: 0.1 }).at;
      assert.ok(Math.abs(movedSlat[0] - restSlat[0] - 0.1) <= 1e-6, `slat0 x moved ${movedSlat[0] - restSlat[0]}`);
      assert.ok(Math.abs(movedSlat[1] - restSlat[1]) <= 1e-9, "slat0 y stays level");
    } finally {
      fixture.close();
    }
  });

  test("reports a negative head width", (): void => {
    refusePart(
      AutoMovieArchetypeRetailCheckout.part({
        kind: "barcodeScanner",
        ...REFERENCE.barcodeScanner,
        headWidth: -0.1,
      }),
      /positive|headWidth/i,
    );
  });

  test("reports a packing area that leaves the counter", (): void => {
    refusePart(
      AutoMovieArchetypeRetailCheckout.part({
        kind: "checkoutCounter",
        ...REFERENCE.checkoutCounter,
        packingLength: 3,
      }),
      /positive|fit|belt|packing/i,
    );
  });
});
