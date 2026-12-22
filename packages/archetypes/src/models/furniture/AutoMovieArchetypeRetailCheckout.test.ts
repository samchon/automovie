import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeRetailCheckout } from "./AutoMovieArchetypeRetailCheckout";

const FILE = "src/models/furniture/AutoMovieArchetypeRetailCheckout.test.ts";
const REFERENCE = AutoMovieArchetypeRetailCheckout.REFERENCE;

describe("AutoMovieArchetypeRetailCheckout", (): void => {
  test("builds a barcode scanner from its authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        location: { file: FILE, line: 13, column: 7 },
        kind: "barcodeScanner",
        ...REFERENCE.barcodeScanner,
      }),
    );
    assert.ok(built.success, JSON.stringify(built));
  });

  test("builds a checkout counter from its authored layout", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        location: { file: FILE, line: 24, column: 7 },
        kind: "checkoutCounter",
        ...REFERENCE.checkoutCounter,
      }),
    );
    assert.ok(built.success, JSON.stringify(built));
  });

  test("refuses a negative head width, naming it", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        location: { file: FILE, line: 35, column: 7 },
        kind: "barcodeScanner",
        ...REFERENCE.barcodeScanner,
        headWidth: -0.1,
      }),
    );
    assert.ok(!built.success);
    assert.ok(
      built.errors.some(({ segments }) => segments.includes("headWidth")),
    );
  });

  test("refuses a packing area that leaves the counter", (): void => {
    const built = compiler.model.compile(
      AutoMovieArchetypeRetailCheckout.create({
        location: { file: FILE, line: 50, column: 7 },
        kind: "checkoutCounter",
        ...REFERENCE.checkoutCounter,
        packingLength: 3,
      }),
    );
    assert.ok(!built.success);
    assert.ok(
      built.errors.some(
        ({ reason, fix }) =>
          /packing area fit along the counter/.test(reason) &&
          fix.includes("packingLength"),
      ),
      JSON.stringify(built),
    );
  });
});
