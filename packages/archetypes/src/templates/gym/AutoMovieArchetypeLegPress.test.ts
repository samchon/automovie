import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeLegPress } from "./AutoMovieArchetypeLegPress";

const { mass: lpMass, ...lpRest } = GYM_INPUTS.legPress;
const machine = { ...lpRest, massKg: lpMass } as const;
const discs = { load: 60, stack: 0.15, disc: 0.45 } as const;

describe("AutoMovieArchetypeLegPress", (): void => {
  test("stands on the floor, runs the sled up the slope, and carries loaded discs on pegs", (): void => {
    const parts = {
      bare: AutoMovieArchetypeLegPress.part(machine),
      shallow: AutoMovieArchetypeLegPress.part({ ...machine, incline: 30 }),
      loaded: AutoMovieArchetypeLegPress.part({ ...machine, discs }),
    };
    const fixture = openPartFixture(parts);
    try {
      assertNear(fixture.extent("bare").min.y, 0, "floor");
      assertNear(fixture.port("bare", "seat").at[1], machine.seat.height, "seat");
      assertNear(fixture.port("bare", "seat").at[2], 0, "seat edge");
      const back = fixture.port("bare", "backRest").at;
      const lean = (machine.back.lean * Math.PI) / 180;
      assertNear(back[1], machine.seat.height + (machine.back.length / 2) * Math.cos(lean), "back height");
      assertNear(back[2], -machine.seat.depth - (machine.back.length / 2) * Math.sin(lean), "back setback");
      assertNear(fixture.weigh("bare").mass, machine.massKg, "bare mass");
      assertNear(fixture.weigh("loaded").mass, machine.massKg + 2 * discs.load, "loaded mass");
      assertNear(fixture.port("bare", "leftPegMount").at[0], machine.plate.width / 2, "bare peg");
      assertNear(fixture.port("loaded", "rightPegMount").at[0], -(machine.plate.width / 2 + discs.stack), "loaded peg");

      for (const [key, incline] of [["bare", machine.incline], ["shallow", 30]] as const) {
        const rest = fixture.port(key, "leftFoot").at;
        const far = fixture.port(key, "leftFoot", { press: machine.travel }).at;
        const turn = (incline * Math.PI) / 180;
        const rise = (machine.tube + machine.plate.height) / 2;
        assertNear(
          rest[1],
          machine.low + machine.start * Math.sin(turn) + rise * Math.cos(turn),
          `${incline} foot height`,
        );
        assertNear(
          rest[2],
          machine.ahead + machine.start * Math.cos(turn) - rise * Math.sin(turn),
          `${incline} foot reach`,
        );
        assertNear(far[1] - rest[1], machine.travel * Math.sin(turn), `${incline} up`);
        assertNear(far[2] - rest[2], machine.travel * Math.cos(turn), `${incline} away`);
        for (const id of ["seat", "leftSeatGrip", "backRest"] as const) {
          assert.deepEqual(fixture.port(key, id, { press: machine.travel }).at, fixture.port(key, id).at);
        }
      }
      const pegDy = fixture.port("loaded", "leftPegMount", { press: 0.3 }).at[1] - fixture.port("loaded", "leftPegMount").at[1];
      const footDy = fixture.port("loaded", "leftFoot", { press: 0.3 }).at[1] - fixture.port("loaded", "leftFoot").at[1];
      assertNear(pegDy, footDy, "pegs travel with footplate");
    } finally {
      fixture.close();
    }
    assertPartDualDetail({ bare: parts.bare, loaded: parts.loaded });
  });
});
