import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeVacuumCleaner } from "./AutoMovieArchetypeVacuumCleaner";

test("stands a cleaner on its head and wheels", () =>
  assertObjectPart(AutoMovieArchetypeVacuumCleaner.part(), {
    kg: 5,
    // Over the wheels' axles, up to the loop and from there to the front of the canister.
    size: [0.3 + 2 * 1.1 * 0.03, 0.08 + 0.0175 + 0.85 + 0.15 + 0.015, 0.22 + 0.1225],
    bare: ["wheelSpin"],
  }));

test("leans the wand of a cleaner back with its loop and its trigger", () =>
  readObjects({ cleaner: AutoMovieArchetypeVacuumCleaner.part() }, ({ site, port }) => {
    const [y, z]: readonly [number, number] = [0.0975, -0.055];
    assertTriple(site("cleaner", "grip").at, [0, y + 1, z - 0.075], "loop upright");
    const lean: number = (70 * Math.PI) / 180;
    const [sine, cosine] = [Math.sin(lean), Math.cos(lean)];
    // The loop's top lies 1 m along the wand and 0.075 m behind it.
    const held = site("cleaner", "grip", { neckHinge: 70 });
    assertTriple(held.at, [0, y + cosine - 0.075 * sine, z - sine - 0.075 * cosine], "loop leaned");
    // The pulled trigger comes 8 mm nearer to the bar, along the wand.
    const [loose, pulled] = [0, 0.008].map(
      (powerTrigger) => site("cleaner", "powerTriggerPush", { neckHinge: 70, powerTrigger }).at,
    );
    assertTriple(
      [pulled![0] - loose![0], pulled![1] - loose![1], pulled![2] - loose![2]],
      [0, 0.008 * cosine, -0.008 * sine],
      "way of the trigger",
    );
    assertTriple(site("cleaner", "floorHead", { neckHinge: 70 }).at, [0, 0, 0], "head");
    // Rolling ahead, the top of a wheel goes to the front.
    const spin = (wheelSpin: number) => port("cleaner", "joint:wheelSpin", { wheelSpin });
    assertTriple(spin(0).at, [0, 0.045, z], "axle");
    assertTriple(spin(90).along, [0, 0, -1], "mark that was under the axle");
  }));

test("carries a longer trigger stroke along the partly leaned wand", () =>
  readObjects({ cleaner: AutoMovieArchetypeVacuumCleaner.part({ triggerTravel: 0.01 }) }, ({ site }) => {
    const tilted = { neckHinge: 30 };
    const rest = site("cleaner", "powerTriggerPush", tilted).at;
    for (const powerTrigger of [0.005, 0.01]) {
      const pose = { ...tilted, powerTrigger };
      assertTriple(site("cleaner", "powerTriggerPush", pose).at, [
        rest[0], rest[1] + powerTrigger * Math.sqrt(3) / 2, rest[2] - powerTrigger / 2,
      ], "trigger follows the wand");
      assertTriple(site("cleaner", "grip", pose).at,
        site("cleaner", "grip", tilted).at, "the fixed grip stays on the loop");
      assertTriple(site("cleaner", "floorHead", pose).at, [0, 0, 0], "floor head stays");
    }
  }));
