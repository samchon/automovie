import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypePaymentHardware } from "./AutoMovieArchetypePaymentHardware";

const { paymentCard, cardTerminal } =
  AutoMovieArchetypePaymentHardware.REFERENCE;

const hardware = (
  kind: AutoMovieArchetypePaymentHardware.Kind,
  dimensions: Partial<
    Record<AutoMovieArchetypePaymentHardware.Dimension, number>
  >,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypePaymentHardware.create({
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  archetypeFamilyCompiler.model.compile(declaration).success;

describe("AutoMovieArchetypePaymentHardware", (): void => {
  test("builds each kind from its reference layout", (): void => {
    assert.ok(compiles(hardware("paymentCard", paymentCard)));
    assert.ok(compiles(hardware("cardTerminal", cardTerminal)));
  });

  test("reports a build whose keypad reaches the screen", (): void => {
    const terminal = AutoMovieArchetypePaymentHardware.create({
      ...cardTerminal,
      kind: "cardTerminal",
      build: { keypadRim: 0.6 },
    });
    assert.ok(!compiles(terminal));
  });

  test("reports the measures of the other kind", (): void => {
    assert.ok(!compiles(hardware("paymentCard", cardTerminal)));
  });

  test("reports a chip slot narrower than a card", (): void => {
    const terminal = { ...cardTerminal, slotWidth: 0.05 };
    assert.ok(!compiles(hardware("cardTerminal", terminal)));
  });
});
