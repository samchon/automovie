import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeLeverMachine } from "./AutoMovieArchetypeLeverMachine";

const location = { file: "src/models/gym/AutoMovieArchetypeLeverMachine.test.ts", line: 11, column: 18 };
const { extension, proneCurl, seatedCurl, chestPress } = GYM_INPUTS.leverMachine;
const radians = (degrees: number): number => degrees * Math.PI / 180;

describe("AutoMovieArchetypeLeverMachine", (): void => {
  test("swings its end round the axis by the arm from the stated start", (): void => {
    for (const [params, id] of [
      [extension, "roller"], [proneCurl, "roller"], [seatedCurl, "roller"], [chestPress, "leftGrip"],
    ] as const) {
      const { reader, site } = prepareArchetype(AutoMovieArchetypeLeverMachine.create({ location, ...params }));
      assertNear(archetypeExtent(reader, "y").low, 0, "floor");
      for (const share of [0, 0.5, 1]) {
        const swing = params.lever.travel * share;
        const angle = radians(params.lever.start + (params.lever.way === "raise" ? swing : -swing));
        const place = site(id, { lever: [swing] });
        assertNear(place.y, params.pivot.height - params.lever.arm * Math.cos(angle), `${id} ${share} up`);
        assertNear(place.z, params.pivot.ahead + params.lever.arm * Math.sin(angle), `${id} ${share} ahead`);
      }
      assert.deepEqual(site("seat", { lever: [params.lever.travel] }), site("seat"));
    }
  });

  test("lifts only the selected plates, by their rise over the whole swing", (): void => {
    const { model, reader } = prepareArchetype(AutoMovieArchetypeLeverMachine.create({ location, ...extension }));
    const { stack } = extension;
    const base = (part: string, swing: number) => archetypeExtent(reader, "y", [part], { lever: [swing] }).low;
    assertNear(base("stack-lifted", extension.lever.travel) - base("stack-lifted", 0), stack.rise, "whole swing");
    assertNear(base("stack-lifted", extension.lever.travel / 2) - base("stack-lifted", 0), stack.rise / 2, "half");
    assertNear(base("stack-resting", extension.lever.travel), base("stack-resting", 0), "the rest stays");
    assertNear(model.properties!.mass, extension.mass, "mass");
    assertNear(model.masses["stack-lifted"]!, stack.selected, "selected");
    const whole = prepareArchetype(AutoMovieArchetypeLeverMachine.create({
      location, ...extension, stack: { ...stack, selected: stack.mass },
    }));
    assert.equal(whole.model.masses["stack-resting"], undefined);
    assertNear(whole.model.masses["stack-lifted"]!, stack.mass, "whole stack");
  });

  test("offers a roller to a leg, handles to the hands and a roller over the thighs", (): void => {
    const legs = prepareArchetype(AutoMovieArchetypeLeverMachine.create({ location, ...seatedCurl }));
    assertNear(legs.affordance("roller").radius!, seatedCurl.end.diameter / 2, "roller");
    assertNear(legs.site("lapHold").y, seatedCurl.seat.height + seatedCurl.lap.rise, "lap");
    const hands = prepareArchetype(AutoMovieArchetypeLeverMachine.create({ location, ...chestPress }));
    assertNear(
      hands.site("leftGrip").x - hands.site("rightGrip").x, chestPress.lever.spacing - chestPress.end.length, "grips",
    );
    assertNear(hands.affordance("leftGrip").aperture!, chestPress.end.diameter, "handle");
    const bench = prepareArchetype(AutoMovieArchetypeLeverMachine.create({ location, ...proneCurl }));
    assertNear(bench.affordance("seat").depth!, proneCurl.seat.depth, "bench");
    assert.equal(bench.affordance("seat").back, undefined);
  });

  test("builds the axle, the guide rods and the thigh roller's posts at an author's own sizes", (): void => {
    const { reader } = prepareArchetype(AutoMovieArchetypeLeverMachine.create({
      location, ...seatedCurl,
      pivot: { ...seatedCurl.pivot, axle: 0.02 },
      lap: { ...seatedCurl.lap, post: 0.025 },
      stack: { ...seatedCurl.stack, rod: 0.022, rodSpacing: 0.18, cable: 0.006 },
    }));
    assertNear(archetypeExtent(reader, "y", ["axle-left"]).size, 0.02, "axle");
    assertNear(archetypeExtent(reader, "x", ["lap-post-left"]).size, 0.025, "roller's post");
    assertNear(archetypeExtent(reader, "x", ["lap-post-left"]).low, seatedCurl.seat.width / 2, "beside the seat");
    const rod = archetypeExtent(reader, "x", ["rod-left"]);
    assertNear(rod.size, 0.022, "rod");
    assertNear((rod.low + rod.high) / 2, 0.09, "half the rods' distance");
  });

  test("refuses arms in the seat, a stack through its beam and more plates than it has", (): void => {
    for (const [change, reason] of [
      [{ lever: { ...extension.lever, spacing: 0.3 } }, /beside the seat/],
      [{ stack: { ...extension.stack, rise: 1.5 } }, /under its beam/],
      [{ stack: { ...extension.stack, selected: extension.stack.mass + 1 } }, /selected|pin stands/],
      [{ end: { type: "handles", length: 0.5, diameter: 0.03 } }, /between the arms/],
      [{ stack: { ...extension.stack, rodSpacing: extension.stack.width } }, /rods run through the plates/],
    ] as const)
      assertArchetypeRefused(AutoMovieArchetypeLeverMachine.create({ location, ...extension, ...change }), reason);
  });
});
