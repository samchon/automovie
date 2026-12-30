import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDrawnExtent } from "../../../internal/test/archetypes/assertDrawnExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeCamera as Camera } from "./AutoMovieArchetypeCamera";
import { AutoMovieArchetypeDeskMonitor as DeskMonitor } from "./AutoMovieArchetypeDeskMonitor";
import { AutoMovieArchetypeDesktopKeyboard as DesktopKeyboard } from "./AutoMovieArchetypeDesktopKeyboard";
import { AutoMovieArchetypeEarbuds as Earbuds } from "./AutoMovieArchetypeEarbuds";
import { AutoMovieArchetypeLaptop as Laptop } from "./AutoMovieArchetypeLaptop";
import { AutoMovieArchetypePaymentHardware as PaymentHardware } from "./AutoMovieArchetypePaymentHardware";
import { AutoMovieArchetypePresentationTools as PresentationTools } from "./AutoMovieArchetypePresentationTools";
import { AutoMovieArchetypeRadio as Radio } from "./AutoMovieArchetypeRadio";
import { AutoMovieArchetypeRemote as Remote } from "./AutoMovieArchetypeRemote";
import { AutoMovieArchetypeStylus as Stylus } from "./AutoMovieArchetypeStylus";
import { AutoMovieArchetypeTablet as Tablet } from "./AutoMovieArchetypeTablet";

type Specimen = [
  string, "x" | "y" | "z", number, number, (value: number) => IAutoMoviePartAssembly, number?,
];

// The camera's screen, radio controls and the tablet's glass can stand proud of their shells.
const cases: readonly Specimen[] = [
  ["Camera height", "y", 0.065, 0.075, (height) => Camera.part({ height }), 0.0003],
  ["DeskMonitor panelWidth", "x", 0.56, 0.61, (panelWidth) => DeskMonitor.part({ panelWidth })],
  ["DesktopKeyboard width", "x", 0.43, 0.45, (width) => DesktopKeyboard.part({ width })],
  ["Earbuds caseWidth", "x", 0.072, 0.079, (caseWidth) => Earbuds.part({ kind: "chargingCase", caseWidth })],
  ["Laptop width", "x", 0.32, 0.35, (width) => Laptop.part({ width })],
  ["PaymentHardware width", "x", 0.084, 0.09, (width) => PaymentHardware.part({ kind: "paymentCard", width }), 0.00005],
  ["PresentationTools length", "x", 0.15, 0.17, (length) => PresentationTools.part({ kind: "boardEraser", length }), 0.0003],
  ["Radio thickness", "z", 0.036, 0.04, (thickness) => Radio.part({ thickness }), 0.0001],
  ["Remote height", "y", 0.15, 0.17, (height) => Remote.part({ height })],
  ["Stylus length", "z", 0.16, 0.18, (length) => Stylus.part({ length }), 0.00015],
  ["Tablet width", "x", 0.185, 0.196, (width) => Tablet.part({ width }), 0.0002],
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
