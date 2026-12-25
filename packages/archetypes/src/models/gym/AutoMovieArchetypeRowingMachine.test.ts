import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeRowingMachine } from "./AutoMovieArchetypeRowingMachine";

const gym = { ...GYM_INPUTS.rower, legs: "standard" } as const;
/** The maker's machine on its standard legs: a seat 14 in high, 57 lb in all. */
const STANDARD = { seatHeight: 14 * AutoMovieArchetypeUnits.INCH, mass: 57 * AutoMovieArchetypeUnits.POUND } as const;
/** An author's own short machine for a child, low and closed, on no maker's legs. */
const short = {
  legs: "specimen", length: 1.7, width: 0.5, seatHeight: 0.28, mass: 18, chain: 0.004,
  handleWidth: 0.36, rail: 0.06, seatWidth: 0.24, seatDepth: 0.2, seatThickness: 0.04,
  reach: 0.7, plateWidth: 0.1, plateHeight: 0.22, plateThickness: 0.015, tilt: 50,
  grip: 0.025, footDepth: 0.05, caseWidth: 0.2, caseHeight: 0.3, caseDepth: 0.3,
  handleRise: 0.28, handleInset: 0.33, plateInset: 0.42, plateGap: 0.12,
  seatTravel: 0.55, handleTravel: 0.8,
} as const;

describe("AutoMovieArchetypeRowingMachine", (): void => {
  test("stands at the size of the maker's machine or at every size its author states", (): void => {
    for (const [params, length, width, seat, mass] of [
      [gym, 2.4384, 0.6096, STANDARD.seatHeight, STANDARD.mass],
      [short, 1.7, 0.5, 0.28, 18],
    ] as const) {
      const { model, reader, site, affordance } = prepareArchetype(
        AutoMovieArchetypeRowingMachine.create({ ...params }),
      );
      assertNear(archetypeExtent(reader, "z").size, length, "length");
      assertNear(archetypeExtent(reader, "x", ["rearFoot"]).size, width, "width");
      assertNear(archetypeExtent(reader, "y", ["frontFoot"]).low, 0, "floor");
      assertNear(site("seat").y, seat, "seat");
      assertNear(model.properties!.mass, mass, "mass");
      const front = length / 2;
      const top = seat - params.seatThickness;
      assertNear(site("seat").z, front - params.reach, "seat at the catch");
      assertNear(site("handle").z, front - params.handleInset, "handle on its hook");
      assertNear(archetypeExtent(reader, "x", ["handle"]).size, params.handleWidth, "handle");
      const housing = ["flywheel"];
      assertNear(archetypeExtent(reader, "x", housing).size, params.caseWidth, "housing across");
      assertNear(archetypeExtent(reader, "y", housing).low, top, "housing on the rail");
      assertNear(archetypeExtent(reader, "y", housing).size, params.caseHeight, "housing up");
      assertNear(archetypeExtent(reader, "z", housing).high, front, "housing at the front");
      assertNear(archetypeExtent(reader, "z", housing).size, params.caseDepth, "housing along");
      const plate = archetypeExtent(reader, "x", ["leftFootPlate"]);
      assertNear(plate.low, params.plateGap / 2, "plates apart");
      assertNear(plate.size, params.plateWidth, "plate");
      assert.equal(affordance("leftFoot").depth, params.plateHeight);
    }
  });

  test("draws the chain after the handle, and carries neither seat nor fan with it", (): void => {
    for (const params of [gym, short]) {
      const { reader, site, line } = prepareArchetype(AutoMovieArchetypeRowingMachine.create({ ...params }));
      const rest = line("chain");
      const drawn = line("chain", { handleTravel: [params.handleTravel] });
      assertNear(rest.length, params.handleInset - params.caseDepth, "chain at rest");
      assertNear(drawn.length - rest.length, params.handleTravel, "chain drawn out");
      assertNear(drawn.to.z, archetypeExtent(reader, "z", ["flywheel"]).low, "chain out of the housing");
      assertNear(site("seat", { handleTravel: [params.handleTravel] }).z, site("seat").z, "seat stays");
    }
  });

  test("turns a fan inside its housing, clear of it all round", (): void => {
    const { fan } = gym;
    const { model, reader, affordance, site } = prepareArchetype(
      AutoMovieArchetypeRowingMachine.create({ ...gym }),
    );
    const wheel = affordance("fan");
    assert.ok(wheel.kind === "hinge" && wheel.endless);
    assertNear(affordance("fan").radius!, fan.diameter / 2, "fan");
    assertNear(archetypeExtent(reader, "x", ["fan"]).size, fan.thickness, "fan thickness");
    for (const axis of ["y", "z"] as const) {
      const disc = archetypeExtent(reader, axis, ["fan"]);
      const housing = archetypeExtent(reader, axis, ["flywheel"]);
      assertNear((disc.low + disc.high) / 2, (housing.low + housing.high) / 2, `fan centred along ${axis}`);
      assertNear(site("fan")[axis], (housing.low + housing.high) / 2, `axle along ${axis}`);
    }
    // The housing keeps its opening: its mass is less than the closed box's share.
    // Round its opening it is built of several solids of one name.
    const housing = (from: typeof model): number => from.parts
      .filter(({ name }) => name === "flywheel")
      .reduce((mass, { id }) => mass + from.masses[id]!, 0);
    const closed = prepareArchetype(AutoMovieArchetypeRowingMachine.create({ ...gym, fan: undefined })).model;
    assert.ok(housing(model) > 0);
    assert.ok(housing(model) < housing(closed));
    assert.ok(!closed.affordances.some(({ id }) => id === "fan"));
  });

  test("takes a seat height or a mass over the legs, and reports what cannot meet", (): void => {
    const create = (params: Partial<AutoMovieArchetypeRowingMachine.IParams>) =>
      AutoMovieArchetypeRowingMachine.create({ ...gym, ...params });
    const raised = prepareArchetype(create({ seatHeight: 0.45 }));
    assertNear(raised.site("seat").y, 0.45, "stated seat");
    assertNear(raised.model.properties!.mass, STANDARD.mass, "the legs' mass");
    assertArchetypeFault(create({ length: 1.5 }), /full seat on the rail/);
    assertArchetypeFault(create({ width: 0.25 }), /stretchers fit within the machine width/);
    // A closed housing stops the handle; an open one lets it through as far as the fan.
    assertArchetypeFault(create({ handleInset: 0.4, fan: undefined }), /handle enters .* into flywheel/);
    assertArchetypeFault(create({ handleInset: 0.4 }), /handle enters .* into fan/);
    assertArchetypeFault(create({ plateInset: 0.95 }), /seat enters .* into \w+FootPlate/);
    assertArchetypeFault(create({ fan: { diameter: 0.48, thickness: 0.1 } }), /within the length of the housing/);
    assertArchetypeFault(create({ fan: { diameter: 0.3, thickness: 0.4 } }), /stays stand in the housing beside the fan/);
  });
});
