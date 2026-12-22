import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeRetailCheckout } from "./AutoMovieArchetypeRetailCheckout";

const FILE = "src/models/furniture/AutoMovieArchetypeRetailCheckout.test.ts";

describe("AutoMovieArchetypeRetailCheckout", (): void => {
  test("builds a barcode scanner from its authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        location: { file: FILE, line: 12, column: 7 },
        kind: "barcodeScanner",
        ...AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner,
      }, 1),
    );
    assert.ok(built.success);
  });

  test("builds a checkout counter from its authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        location: { file: FILE, line: 23, column: 7 },
        kind: "checkoutCounter",
        ...AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter,
      }, 1),
    );
    assert.ok(built.success);
  });

  test("refuses a negative scanner head width, naming it", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        location: { file: FILE, line: 34, column: 7 },
        kind: "barcodeScanner",
        ...AutoMovieArchetypeRetailCheckout.REFERENCE.barcodeScanner,
        headWidth: -0.1,
      }, 1),
    );
    assert.ok(!built.success);
    assert.ok(built.errors.some(({ segments }) => segments.includes("headWidth")));
  });

  test("refuses a belt, scanner and packing area longer than the counter, naming the packing area", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        location: { file: FILE, line: 47, column: 7 },
        kind: "checkoutCounter",
        ...AutoMovieArchetypeRetailCheckout.REFERENCE.checkoutCounter,
        packingLength: 3,
      }, 1),
    );
    assert.ok(!built.success);
    assert.ok(built.errors.some(({ segments }) => segments.includes("packingLength")));
  });
});
