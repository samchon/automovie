import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";
import { createSpacecraftArchetype } from "./createSpacecraftArchetype";
import type { AutoMovieArchetypeSpacecraft } from "../../vehicles/air/AutoMovieArchetypeSpacecraft";
import { AutoMovieCoreModelValidation, AutoMovieCoreQuaternion } from "@automovie/core";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";

describe("createSpacecraftArchetype", (): void => {
  /** One millimetre of placement resolution on this metre-scale set. */
  const MM: number = 0.001;

  /** An authored 8 by 4 m transport with a 1.4 by 2.1 m hatch over a 3 m walkway. */
  const PARAMS: AutoMovieArchetypeSpacecraft.IParams = { id: "civilian-transport", length: 8, width: 4, cabinHeight: 2.75, hatchWidth: 1.4, hatchHeight: 2.1, walkwayLength: 3 };

  function close(actual: number, expected: number, label: string): void {
    assert.ok(Math.abs(actual - expected) <= MM, `${label}: ${actual} is not ${expected}`);
  }

  test("boards flush from the walkway through the rear aperture onto the deck", (): void => {
    const set = requireArchetypeFixture(createSpacecraftArchetype(PARAMS, 18));
    assert.ok(AutoMovieCoreModelValidation.validateModel({ model: set }).success);
    assert.equal(set.id, "civilian-transport");
    const aperture: IAutoMovieAffordance = set.affordance("boardingOpening");
    const walkway: IAutoMovieAffordance = set.affordance("boardingWalkway");
    const floor: IAutoMovieAffordance = set.affordance("cabinFloor");
    assert.deepEqual([aperture.kind, walkway.kind, floor.kind], ["aperture", "surface", "surface"]);
    close(aperture.frame.translation.z, -4, "aperture at the rear");
    close(aperture.width!, 1.4, "aperture width");
    close(aperture.height!, 2.1, "aperture height");
    close(archetypeExtent(set, "x", ["rear-port"]).low, 0.7, "port jamb");
    close(archetypeExtent(set, "x", ["rear-starboard"]).high, -0.7, "starboard jamb");
    close(archetypeExtent(set, "y", ["rear-lintel"]).low, 2.1, "lintel");
    const run = archetypeExtent(set, "z", ["walkway"]);
    close(run.high, -4, "walkway ends at the aperture");
    close(run.size, 3, "walkway run");
    close(archetypeExtent(set, "z", ["cabin-deck"]).low, -4, "deck starts at the aperture");
    close(walkway.frame.translation.y, archetypeExtent(set, "y", ["walkway"]).high, "walkway contact");
    close(floor.frame.translation.y, archetypeExtent(set, "y", ["cabin-deck"]).high, "deck contact");
    close(walkway.frame.translation.y, floor.frame.translation.y, "walkway flush with the deck");
    close(aperture.frame.translation.y, floor.frame.translation.y, "threshold at the deck");
  });

  test("tapers the hull to a narrower windscreen while keeping the cabin hollow and its headroom", (): void => {
    const set = requireArchetypeFixture(createSpacecraftArchetype(PARAMS, 18));
    const port = archetypeExtent(set, "x", ["cabin-port"]);
    close(port.high, 2, "half the width");
    assert.ok(archetypeExtent(set, "x", ["windscreen"]).high < port.high - 0.5, "narrower windscreen");
    close(archetypeExtent(set, "z", ["windscreen"]).high, 4, "nose");
    close(archetypeExtent(set, "y", ["cabin-roof"]).low, 2.75, "headroom");
    assert.ok(port.low > 1.7 && -1.7 > archetypeExtent(set, "x", ["cabin-starboard"]).high, "hollow cabin");
  });

  test("swings the hatch out a right angle with its grip, leaving the walkway in place", (): void => {
    const set = requireArchetypeFixture(createSpacecraftArchetype(PARAMS, 18));
    const pivot: IAutoMovieVector3 = set.affordance("boardingHatch").frame.translation;
    const shut: IAutoMovieVector3 = set.affordance("boardingHandle").frame.translation;
    const open = requireArchetypeFixture(set.articulate({ boardingHatch: 90 }));
    const handle: IAutoMovieVector3 = open.affordance("boardingHandle").frame.translation;
    close(archetypeExtent(set, "x", ["hatch-leaf"]).size, 1.4, "shut leaf spans the aperture");
    close(archetypeExtent(open, "x", ["hatch-leaf"]).high, -0.7, "open leaf outside the clear width");
    close(archetypeExtent(open, "z", ["hatch-leaf"]).low, -5.4, "open leaf swings out");
    close(handle.x, pivot.x - (pivot.z - shut.z), "grip x");
    close(handle.y, shut.y, "grip y");
    close(handle.z, pivot.z - (shut.x - pivot.x), "grip z");
    const rod = archetypeExtent(open, "x", ["hatch-grip"]);
    close(handle.x, (rod.low + rod.high) / 2, "grip on its rod");
    close(archetypeExtent(open, "z", ["walkway"]).high, -4, "walkway fixed");
  });

  test("fixes two cabin handrails along the wall, clear of it, that stay as the hatch opens", (): void => {
    const set = requireArchetypeFixture(createSpacecraftArchetype(PARAMS, 18));
    const open = requireArchetypeFixture(set.articulate({ boardingHatch: 90 }));
    const wall: number = archetypeExtent(set, "x", ["cabin-starboard"]).high;
    for (const [id, station] of [
      ["aftHandrail", -2.8],
      ["forwardHandrail", -0.4],
    ] as const) {
      const rail: IAutoMovieAffordance = set.affordance(id);
      const grip: IAutoMovieVector3 = rail.frame.translation;
      assert.equal(rail.kind, "bar");
      assert.equal(rail.rides, undefined);
      close(grip.z, station, `${id} station`);
      close(grip.y, 1.63, `${id} height`);
      const moved: IAutoMovieVector3 = open.affordance(id).frame.translation;
      close(Math.hypot(moved.x - grip.x, moved.y - grip.y, moved.z - grip.z), 0, `${id} fixed`);
      close(rail.aperture!, 0.032, `${id} diameter`);
      close(rail.length!, archetypeExtent(set, "z", [id]).size, `${id} length`);
      close(AutoMovieCoreQuaternion.rotateVector(rail.frame.rotation, { x: 0, y: 1, z: 0 }).x, 1, `${id} faces the cabin`);
      close(AutoMovieCoreQuaternion.rotateVector(rail.frame.rotation, { x: 1, y: 0, z: 0 }).z, 1, `${id} along the cabin`);
      assert.ok(archetypeExtent(set, "x", [id]).low - wall > 0.08, `${id} hand clearance`);
      close(archetypeExtent(set, "x", [`${id}-aft-bracket`, `${id}-forward-bracket`]).low, wall, `${id} brackets on the wall`);
    }
  });

  test("seats the crew facing its console in a tight cabin, clear of the boarding lane", (): void => {
    const tight = requireArchetypeFixture(createSpacecraftArchetype({ width: 3.4, length: 6, cabinHeight: 2.45, hatchWidth: 1.6, hatchHeight: 2.2 }, 20));
    assert.ok(AutoMovieCoreModelValidation.validateModel({ model: tight }).success);
    const seat: IAutoMovieAffordance = tight.affordance("crewSeat");
    const controls: IAutoMovieAffordance = tight.affordance("controlConsole");
    assert.equal(seat.kind, "seat");
    assert.equal(controls.kind, "surface");
    assert.ok(seat.frame.translation.z < controls.frame.translation.z);
    close(seat.frame.translation.z, archetypeExtent(tight, "z", ["seat-pan"]).high, "seat front edge");
    close(seat.frame.translation.y, archetypeExtent(tight, "y", ["seat-pan"]).high, "seat on its pan");
    close(controls.frame.translation.y, archetypeExtent(tight, "y", ["console-top"]).high, "console top");
    assert.ok(archetypeExtent(tight, "x", ["seat-pan"]).low > 0.8, "boarding lane clear");
  });
});
