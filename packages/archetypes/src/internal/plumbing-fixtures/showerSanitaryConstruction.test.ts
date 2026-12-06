import type { IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeSanitary } from "../../architecture/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { SanitaryConstructionDrawn } from "./SanitaryConstructionDrawn";
import { showerSanitaryConstruction } from "./showerSanitaryConstruction";

// A 0.9 m square inside behind 0.05 m walls 2 m tall over a 0.1 m threshold: the
// seat 0.4 m deep at 0.45 m runs 0.825 m, 75 mm short of the entry.
const DRAWN: SanitaryConstructionDrawn = { interior: 0.9, wallHeight: 2, threshold: 0.1, seat: 0.45, seatDepth: 0.4, control: 1 };
const RUN: number = 0.9 - 0.075;

describe("showerSanitaryConstruction", (): void => {
  test("walls the tray on three sides and folds the seat out of the +X wall", (): void => {
    const shower = built();
    box(shower.parts, "tray", [1, 0.1, 0.95], { x: 0, y: 0.05, z: 0.475 });
    box(shower.parts, "wall-back", [1, 1.9, 0.05], { x: 0, y: 1.05, z: 0.025 });
    box(shower.parts, "wall-left", [0.05, 1.9, 0.9], { x: 0.475, y: 1.05, z: 0.5 });
    box(shower.parts, "wall-right", [0.05, 1.9, 0.9], { x: -0.475, y: 1.05, z: 0.5 });
    box(shower.parts, "seat", [0.4, 0.03, RUN], { x: 0.25, y: 0.435, z: 0.05 + RUN / 2 });
  });

  test("opens the entry over the threshold and turns the valve across from the seat's middle", (): void => {
    const shower = built();
    const tray = shower.affordance("tray");
    near(tray.frame.translation, { x: 0, y: 0.1, z: 0.5 });
    assert.deepEqual([tray.width, tray.depth], [0.9, 0.9]);
    near(shower.affordance("threshold").frame.translation, { x: 0, y: 0.1, z: 0.95 });
    const entry = shower.affordance("entry");
    assert.equal(entry.width, 0.9);
    assert.ok(Math.abs((entry.height ?? NaN) - 1.9) <= 1e-12);
    const seat = shower.affordance("seat");
    near(seat.frame.translation, { x: 0.05, y: 0.45, z: 0.05 + RUN / 2 });
    assert.deepEqual([seat.width, seat.depth], [RUN, 0.4]);
    const control = shower.affordance("control");
    near(control.frame.translation, { x: -0.45, y: 1, z: 0.05 + RUN / 2 });
    assert.equal(control.travel, 150);
  });
});

function built(): AutoMovieArchetype<AutoMovieArchetypeSanitary.Affordance, AutoMovieArchetypeSanitary.Dimension> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeSanitary.Dimension> = new AutoMovieArchetypeDrawSession(
    "sanitary",
    AutoMovieArchetypeSanitary.UNITS,
    1,
    {},
  );
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeSanitary.Affordance, AutoMovieArchetypeSanitary.Dimension> =
    new AutoMovieArchetypeBuilder({ material: "composite", name: "shower", draw });
  showerSanitaryConstruction(builder, DRAWN);
  return builder.build(80);
}

function box(parts: readonly IAutoMovieModelPart[], id: string, sides: readonly [number, number, number], centre: IAutoMovieVector3): void {
  const part: IAutoMovieModelPart | undefined = parts.find((candidate): boolean => candidate.id === id);
  assert.ok(part && part.geometry.type === "primitive" && part.geometry.shape.type === "box", id);
  const { width, height, depth } = part.geometry.shape;
  [width, height, depth].forEach((got: number, axis: number): void =>
    assert.ok(Math.abs(got - (sides[axis] ?? NaN)) <= 1e-12, `${id}: ${got}, ${sides[axis]} expected`),
  );
  near(part.transform?.translation, centre);
}

function near(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(
    actual !== undefined && vclose(actual, expected, 1e-12),
    `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`,
  );
}
