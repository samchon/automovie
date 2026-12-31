import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDrawnExtent } from "../../../internal/test/archetypes/assertDrawnExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeCamera } from "./AutoMovieArchetypeCamera";
import { AutoMovieArchetypeDeskMonitor } from "./AutoMovieArchetypeDeskMonitor";
import { AutoMovieArchetypeDesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeEarbuds } from "./AutoMovieArchetypeEarbuds";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";
import { AutoMovieArchetypePaymentHardware } from "./AutoMovieArchetypePaymentHardware";
import { AutoMovieArchetypePresentationTools } from "./AutoMovieArchetypePresentationTools";
import { AutoMovieArchetypeRadio } from "./AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote } from "./AutoMovieArchetypeRemote";
import { AutoMovieArchetypeStylus } from "./AutoMovieArchetypeStylus";
import { AutoMovieArchetypeTablet } from "./AutoMovieArchetypeTablet";

type Specimen = [
  string, "x" | "y" | "z", number, number, (value: number) => IAutoMoviePartAssembly, number?,
];

// The camera's screen, radio controls and the tablet's glass can stand proud of their shells.
const cases: readonly Specimen[] = [
  ["Camera height", "y", 0.065, 0.075, (height) => AutoMovieArchetypeCamera.part({ height }), 0.0003],
  ["DeskMonitor panelWidth", "x", 0.56, 0.61, (panelWidth) => AutoMovieArchetypeDeskMonitor.part({ panelWidth })],
  ["DesktopKeyboard width", "x", 0.43, 0.45, (width) => AutoMovieArchetypeDesktopKeyboard.part({ width })],
  ["Earbuds caseWidth", "x", 0.072, 0.079, (caseWidth) => AutoMovieArchetypeEarbuds.part({ kind: "chargingCase", caseWidth })],
  ["Laptop width", "x", 0.32, 0.35, (width) => AutoMovieArchetypeLaptop.part({ width })],
  ["PaymentHardware width", "x", 0.084, 0.09, (width) => AutoMovieArchetypePaymentHardware.part({ kind: "paymentCard", width }), 0.00005],
  ["PresentationTools length", "x", 0.15, 0.17, (length) => AutoMovieArchetypePresentationTools.part({ kind: "boardEraser", length }), 0.0003],
  ["Radio thickness", "z", 0.036, 0.04, (thickness) => AutoMovieArchetypeRadio.part({ thickness }), 0.0001],
  ["Remote height", "y", 0.15, 0.17, (height) => AutoMovieArchetypeRemote.part({ height })],
  ["Stylus length", "z", 0.16, 0.18, (length) => AutoMovieArchetypeStylus.part({ length }), 0.00015],
  ["Tablet width", "x", 0.185, 0.196, (width) => AutoMovieArchetypeTablet.part({ width }), 0.0002],
];

test.each(cases)("%s sets the finished span at two specimen sizes", (name, axis, a, b, make, tolerance = 1e-6) => {
  for (const size of [a, b]) {
    const part = make(size);
    const fixture = openPartFixture({ low: { part, detail: "low" }, high: { part, detail: "high" } });
    try {
      const { plain, drawn } = assertDrawnExtent(fixture, "low", "high", name);
      for (const { min, max } of [plain, drawn]) {
        const span = max[axis] - min[axis];
        assert.ok(Math.abs(span - size) <= tolerance, `${name} spans ${span} m instead of ${size} m`);
      }
    } finally {
      fixture.close();
    }
  }
});
