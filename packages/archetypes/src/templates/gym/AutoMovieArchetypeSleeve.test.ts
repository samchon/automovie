import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeSleeve } from "./AutoMovieArchetypeSleeve";

const near = (actual: number, expected: number, what: string): void =>
  assert.ok(
    Math.abs(actual - expected) <= 1e-6,
    `${what}: ${actual} instead of ${expected}`,
  );

/** A plate of 5 kg, 25 mm thick. */
const plate = (boreDiameter: number, fitSpec?: string) =>
  AutoMovieArchetypeSleeve.plate({ outerDiameter: 0.45, boreDiameter, thickness: 0.025, kg: 5, fitSpec });

const sleeve = (...plates: readonly AutoMovieArchetypeSleeve.IPlateInstall[]): IAutoMoviePartAssembly =>
  AutoMovieArchetypeSleeve.create({ length: 0.415, diameter: 0.05, collarWidth: 0.03, kg: 4, plates });

/** A bar of 20 kg, 12 of them in the shaft. */
const barbell = (
  left: readonly AutoMovieArchetypeSleeve.IPlateInstall[],
  right: readonly AutoMovieArchetypeSleeve.IPlateInstall[],
): IAutoMoviePartAssembly =>
  AutoMovieArchetypeSleeve.bar({
    between: 1.31,
    shaftDiameter: 0.028,
    grip: 0.81,
    hand: 0.1,
    shaftKg: 12,
    leftSleeve: sleeve(...left),
    rightSleeve: sleeve(...right),
  });

const INNER: AutoMovieArchetypeSleeve.IPlateInstall = { key: "inner", part: plate(0.0504) };
const OUTER: AutoMovieArchetypeSleeve.IPlateInstall = { key: "outer", part: plate(0.0504) };

test("distinguishes installed weights and loose plates", () => {
  const fixture = openPartFixture({
    full: barbell([INNER], [INNER]),
    lighter: barbell([], [INNER]),
    loose: INNER.part,
  });
  const update = (id: string, part: IAutoMoviePartAssembly): boolean =>
    requireArchetypeFixture(fixture.compiler.update(AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(part))));
  try {
    near(fixture.weigh("full").mass, 30, "a bar of 20 kg with two plates of 5 kg");
    assertTriple(fixture.weigh("full").centre, [0, 0, 0], "evenly loaded");

    // The plate that came off is a thing of its own, and nothing weighs twice.
    near(fixture.weigh("lighter").mass, 25, "the bar without one plate");
    near(fixture.weigh("loose").mass, 5, "the plate that came off");
    // The one plate left lies from 0.685 to 0.71 m out on the right.
    assertTriple(fixture.weigh("lighter").centre, [(-5 * 0.6975) / 25, 0, 0], "loaded on one side");

    // One further plate changes the bar and not the loose plate beside it.
    assert.equal(update("full", barbell([INNER], [INNER])), false);
    assert.equal(update("full", barbell([INNER, OUTER], [INNER])), true);
    near(fixture.weigh("full").mass, 35, "a third plate");
    near(fixture.weigh("loose").mass, 5, "the loose plate left alone");
    assertTriple(fixture.port("full", "leftSleeveMount").at, [0.735, 0, 0], "beyond two plates");
    assertTriple(fixture.port("full", "rightSleeveMount").at, [-0.71, 0, 0], "beyond one plate");
  } finally {
    fixture.close();
  }
});

test("turns each sleeve about its own way out of the bar", () => {
  readPart(barbell([INNER], []), (bar) => {
    bar.stands("leftSleeveMount", [0.71, 0, 0], [1, 0, 0]);
    bar.stands("rightSleeveMount", [-0.685, 0, 0], [-1, 0, 0]);
    // A quarter turn brings what looked level straight up on either side.
    for (const [mount, spin, ahead] of [
      ["leftSleeveMount", "spinLeft", -1],
      ["rightSleeveMount", "spinRight", 1],
    ] as const) {
      assertTriple(bar.port(mount).along, [0, 0, ahead], `${mount} at rest`);
      assertTriple(bar.port(mount, { [spin]: 90 }).along, [0, 1, 0], `${mount} turned`);
      assertTriple(bar.port(mount, { [spin]: 90 }).at, bar.port(mount).at, `${mount} stays`);
      // Without limit.
      assertTriple(bar.port(mount, { [spin]: 3690 }).along, [0, 1, 0], `${mount} ten turns on`);
    }
    // The hands and the ends of the bar stay as they are.
    for (const still of ["leftGrip", "leftEnd"])
      assert.deepEqual(bar.port(still, { spinLeft: 90 }), bar.port(still));
    bar.stands("leftEnd", [1.07, 0, 0], [1, 0, 0]);
    bar.stands("rightEnd", [-1.07, 0, 0], [-1, 0, 0]);
    bar.stands("leftGrip", [0.405, 0, 0], [0, 0, -1]);
    assertTriple(bar.port("rightGrip").along, [1, 0, 0], "a grip runs toward +X");
  });
});

test("takes a bore within its clearance of the sleeve and no other", () => {
  // The next plate meets the sleeve and not the wider bore before it.
  readPart(barbell([INNER, { key: "outer", part: plate(0.05) }], []), (bar) =>
    near(bar.weigh().mass, 30, "a close bore beyond a wide one"));
  refusePart(barbell([{ key: "tight", part: plate(0.048) }], []), /clearance/i);
  refusePart(barbell([{ key: "wide", part: plate(0.0545) }], []), /clearance/i);
  refusePart(barbell([{ key: "other", part: plate(0.0504, "one-inch") }], []), /one-inch/);
});
