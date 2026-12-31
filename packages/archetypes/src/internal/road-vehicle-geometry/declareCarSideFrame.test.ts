import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { asPartCase } from "../../executable/cases/internal/asPartCase";
import { CAR_INPUTS } from "../../executable/cases/internal/CAR_INPUTS";
import { AutoMovieArchetypeCar } from "../../templates/vehicles/AutoMovieArchetypeCar";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { prepareArchetype } from "../test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../test/archetypes/requireArchetypeFixture";

for (const [kind, rows] of [["sedan", 2], ["hatchback", 2], ["van", 1], ["pickup", 2]] as const)
  test(`the side of a ${kind} is shut round its windows, which still travel with their doors`, () => {
    const { reader, affordance } = prepareArchetype(
      asPartCase("car", AutoMovieArchetypeCar.part({ ...CAR_INPUTS[kind], kind }), { seed: 7 }),
      { tables: ["extent", "gap"], sites: [] },
    );
    const { gap: shut, inset } = AutoMovieArchetypeCar.BUILD.door;
    const gap = (from: string[], to: string[], state: IAutoMovieModelReader.IState = {}): number =>
      requireArchetypeFixture(reader.read({ type: "gap", state, from, to })).metres;
    const extent = (axis: "x" | "y" | "z", part: string) => archetypeExtent(reader, axis, [part]);
    const near = (value: number, expected: number, name: string): void =>
      assert.ok(Math.abs(value - expected) <= 1e-9, `${name}: ${value} instead of ${expected}`);
    const leaves = [["driver", "driverDoor", "driverWindow"], ["rear-left", "rearLeftDoor", "rearLeftWindow"]] as const;

    // The quarter light fills the corner between the wing, the pillar, the rail and the door.
    const light = "window-quarter-left";
    for (const part of ["wing-front-left", "pillar-front-left", "roof-rail-left", "door-sash-driver-fore"])
      near(gap([light], [part]), 0, `${light} to ${part}`);
    near(extent("y", "roof-rail-left").high, extent("y", "roof").low, "the rail ends under the roof");

    for (const [name, door, window] of leaves.slice(0, rows)) {
      const glass = `window-${name}`;
      const sashes = [`door-sash-${name}-fore`, `door-sash-${name}-aft`];
      // Over the glass a shut line stays, and beside it each post laps its edge from outside.
      near(extent("y", "roof-rail-left").low - extent("y", glass).high, shut, `${glass} under the rail`);
      assert.ok(extent("z", sashes[0]!).low < extent("z", glass).high, `${glass} ahead`);
      assert.ok(extent("z", sashes[1]!).high > extent("z", glass).low, `${glass} behind`);
      assert.ok(extent("z", "roof-rail-left").low <= extent("z", glass).low - inset, `${glass} along the rail`);
      assert.ok(gap([glass], sashes) >= 0.005, `${glass} slides free of its frame`);

      // The whole travel of the leaf leaves what stands still, and the glass goes down as before.
      const swing: number = affordance(door).travel!;
      for (const share of [0.02, 0.25, 0.5, 1])
        assert.ok(gap(sashes, ["roof-rail-left", light, "roof", "pillar-front-left"], { [door]: [share * swing] }) > 0,
          `${name} at ${share}`);
      const down: number = affordance(window).travel!;
      // The glass leans out as it goes down, so the drop is read as a height.
      const lowered = archetypeExtent(reader, "y", [glass], { [window]: [down] }).high;
      near(extent("y", "roof-rail-left").low - lowered, shut + down, `${glass} lowered`);
    }
  });
