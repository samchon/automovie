import { MOBILITY_INPUTS } from "../../../executable/cases/internal/MOBILITY_INPUTS";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectArchetypeKindRefusals } from "../../../executable/cases/internal/inspectArchetypeKindRefusals";
import { inspectArchetypeKindSelection } from "../../../executable/cases/internal/inspectArchetypeKindSelection";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import { prepareStationery, stationerySite } from "../../../internal/test/archetypes/prepareStationery";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeCane } from "./AutoMovieArchetypeCane";
import { AutoMovieArchetypeInfusionStand } from "./AutoMovieArchetypeInfusionStand";
import { AutoMovieArchetypeMobilityAid } from "./AutoMovieArchetypeMobilityAid";
import { AutoMovieArchetypeWalker } from "./AutoMovieArchetypeWalker";

/** The family that builds each kind on its own. */
const OWN: Readonly<
  Record<
    AutoMovieArchetypeMobilityAid.Kind,
    (seed: number) => IAutoMovieModelDeclaration
  >
> = {
  cane: (seed) => AutoMovieArchetypeCane.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeMobilityAid.test.ts", line: 22, column: 19 }, ...MOBILITY_INPUTS.cane }, seed),
  walker: (seed) => AutoMovieArchetypeWalker.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeMobilityAid.test.ts", line: 23, column: 21 }, ...MOBILITY_INPUTS.walker }, seed),
  infusionStand: (seed) => AutoMovieArchetypeInfusionStand.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeMobilityAid.test.ts", line: 24, column: 28 }, ...MOBILITY_INPUTS.infusionStand }, seed),
};

test("builds each kind as that kind's own family builds it from the same seed", (): void => {
  assert.deepEqual(
    inspectArchetypeKindSelection(
      AutoMovieArchetypeMobilityAid.KINDS,
      (kind, seed) => AutoMovieArchetypeMobilityAid.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeMobilityAid.test.ts", line: 31, column: 23 }, ...MOBILITY_INPUTS[kind] }, seed),
      OWN,
    ),
    [],
  );
});

test("lists each kind's own family as its producer, the rollator with the frame", (): void => {
  const { PRODUCERS } = AutoMovieArchetypeMobilityAid;
  const location = { file: "src/models/props/equipment/AutoMovieArchetypeMobilityAid.test.ts", line: 39, column: 3 };
  assert.deepEqual(
    [
      PRODUCERS.cane({ location, ...MOBILITY_INPUTS.cane }, 5),
      PRODUCERS.walker({ location, ...MOBILITY_INPUTS.walker }, 5),
      PRODUCERS.infusionStand({ location, ...MOBILITY_INPUTS.infusionStand }, 5),
    ],
    [
      AutoMovieArchetypeCane.create({ location, ...MOBILITY_INPUTS.cane }, 5),
      AutoMovieArchetypeWalker.create({ location, ...MOBILITY_INPUTS.walker }, 5),
      AutoMovieArchetypeInfusionStand.create({ location, ...MOBILITY_INPUTS.infusionStand }, 5),
    ],
  );
  assert.equal(PRODUCERS.walker, AutoMovieArchetypeWalker.create);
});

test("refuses every kind's banded dimension at twice its maximum, naming it", (): void => {
  assert.deepEqual(
    inspectArchetypeKindRefusals(AutoMovieArchetypeMobilityAid.BANDS, (kind, dimensions) =>
      AutoMovieArchetypeMobilityAid.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeMobilityAid.test.ts", line: 41, column: 7 }, ...MOBILITY_INPUTS[kind], ...dimensions }, 1),
    ),
    [],
  );
});

test("the walker contacts the floor on each front wheel and rear foot", () => {
  for (const model of ["adult", "junior"] as const) {
    const { reader } = prepareStationery(AutoMovieArchetypeWalker.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeMobilityAid.test.ts", line: 49, column: 42 }, ...MOBILITY_INPUTS.walker, model }, 9));
    for (const side of ["Left", "Right"]) {
      const wheel = archetypeExtent(reader, "y", ["legFront" + side + "Wheel"]);
      const foot = archetypeExtent(reader, "y", ["legBack" + side]);
      assert.ok(Math.abs(wheel.low) <= 1e-12 && Math.abs(foot.low) <= 1e-12);
      assert.ok(Math.abs(wheel.size - 0.127) <= 1e-12);
    }
  }
});

test("the cane hand closes around the handle independently of the aluminium shaft", () => {
  const { reader, model } = prepareStationery(AutoMovieArchetypeCane.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeMobilityAid.test.ts", line: 60, column: 47 }, ...MOBILITY_INPUTS.cane }, 3));
  assert.equal(stationerySite(model, "grip").aperture, MOBILITY_INPUTS.cane.handleDiameter);
  assert.ok(Math.abs(archetypeExtent(reader, "x", ["shaft"]).size - 0.01905) <= 1e-12);
  assert.ok(Math.abs(archetypeExtent(reader, "z", ["handle"]).size - MOBILITY_INPUTS.cane.handleLength) <= 1e-12);
});

test("a cane of the author's own shaft is held as its handle measures", () => {
  for (const [diameter, handleDiameter] of [[0.016, 0.034], [0.028, 0.03]] as const) {
    const { reader, model } = prepareStationery(AutoMovieArchetypeCane.create({
      location: { file: "src/models/props/equipment/AutoMovieArchetypeMobilityAid.test.ts", line: 90, column: 47 },
      sizes: "specimen", height: 0.85, diameter, handleDiameter, handleLength: 0.12, mass: 0.45,
    }));
    assert.equal(stationerySite(model, "grip").aperture, handleDiameter);
    assert.ok(Math.abs(archetypeExtent(reader, "x", ["shaft"]).size - diameter) <= 1e-12);
  }
});

test("the weighted base contributes exactly once to the mobile stand", () => {
  const { model } = prepareStationery(AutoMovieArchetypeInfusionStand.create({ location: { file: "src/models/props/equipment/AutoMovieArchetypeMobilityAid.test.ts", line: 67, column: 39 }, ...MOBILITY_INPUTS.infusionStand, height: 1.8 }, 1));
  assert.ok(Math.abs(model.properties!.mass - 12) <= 1e-12);
  assert.ok(Math.abs(stationerySite(model, "hook").frame.translation.y - 1.8) <= 1e-12);
});
