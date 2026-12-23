import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeLegPress } from "./AutoMovieArchetypeLegPress";

const location = { file: "src/models/gym/AutoMovieArchetypeLegPress.test.ts", line: 11, column: 18 };
const machine = GYM_INPUTS.legPress;
const discs = { load: 60, stack: 0.15, disc: 0.45 };

describe("AutoMovieArchetypeLegPress", (): void => {
  test("stands on the floor with a seat behind a plate for both feet", (): void => {
    const { model, reader, affordance, site } = prepareArchetype(AutoMovieArchetypeLegPress.create({ location, ...machine }));
    assertNear(archetypeExtent(reader, "y").low, 0, "floor");
    assertNear(site("seat").y, machine.seat.height, "seat");
    assertNear(site("seat").z, 0, "seat edge");
    assert.ok(site("leftFoot").x > 0 && site("rightFoot").x < 0 && site("leftFoot").z > 0, "feet ahead");
    assertNear(affordance("leftFoot").width!, machine.plate.width / 2, "half of the plate");
    assertNear(affordance("seat").back!, machine.back.length * Math.cos(machine.back.lean * Math.PI / 180), "back");
    assertNear(model.properties!.mass, machine.mass, "mass");
    const sled = ["foot-plate", "runner-left", "runner-right", "pegs"].reduce((sum, id) => sum + model.masses[id]!, 0);
    assertNear(sled, machine.sledMass, "sled");
  });

  test("runs the sled up the slope and leaves the seat and the handles", (): void => {
    for (const incline of [machine.incline, 30]) {
      const { reader, site } = prepareArchetype(AutoMovieArchetypeLegPress.create({ location, ...machine, incline }));
      const state = { press: [machine.travel] };
      const rest = site("leftFoot");
      const far = site("leftFoot", state);
      const turn = incline * Math.PI / 180;
      assertNear(far.y - rest.y, machine.travel * Math.sin(turn), `${incline} up`);
      assertNear(far.z - rest.z, machine.travel * Math.cos(turn), `${incline} away`);
      for (const id of ["seat", "leftHold", "backRest"] as const) assert.deepEqual(site(id, state), site(id));
      assert.ok(archetypeExtent(reader, "y", ["runner-left"], state).high <= archetypeExtent(reader, "y", ["rail-left"]).high + machine.tube * 1.5);
    }
  });

  test("weighs its discs on the sled and seats the next plate outside them", (): void => {
    const bare = prepareArchetype(AutoMovieArchetypeLegPress.create({ location, ...machine }));
    const loaded = prepareArchetype(AutoMovieArchetypeLegPress.create({ location, ...machine, discs }));
    assertNear(loaded.model.properties!.mass, machine.mass + 2 * discs.load, "loaded");
    assertNear(bare.site("pegLeft").x, machine.plate.width / 2, "bare");
    assertNear(loaded.site("pegRight").x, -(machine.plate.width / 2 + discs.stack), "loaded");
    const state = { press: [0.3] };
    const move = (id: "pegLeft" | "leftFoot") => loaded.site(id, state).y - loaded.site(id).y;
    assertNear(move("pegLeft"), move("leftFoot"), "the pegs go with the plate");
  });

  test("refuses a sled that leaves its rails, a stack longer than its peg and handles in the seat", (): void => {
    for (const [change, reason] of [
      [{ travel: 2 }, /stays on its rails/],
      [{ discs: { ...discs, stack: 1 } }, /fits on its peg/],
      [{ holds: { ...machine.holds, spacing: 0.2 } }, /beside the seat/],
      [{ gauge: 1.2 }, /on both rails/],
    ] as const)
      assertArchetypeRefused(AutoMovieArchetypeLegPress.create({ location, ...machine, ...change }), reason);
  });
});
