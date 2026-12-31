import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeJellyfish } from "../../../templates/animals/AutoMovieArchetypeJellyfish";
import { AutoMovieArchetypeElevator } from "../../../templates/architecture/AutoMovieArchetypeElevator";
import { CART_INPUTS } from "./CART_INPUTS";
import { AutoMovieArchetypeHorseCart } from "../../../templates/vehicles/AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeScenicShip } from "../../../templates/vehicles/AutoMovieArchetypeScenicShip";

test("each distal joint bends only the rest of its own strand", () => {
  readPart(AutoMovieArchetypeJellyfish.part({ tentacles: 2, arms: 1, tentacleLength: 0.6 }), (animal) => {
    for (const [joint, tip, length] of [
      ["tentacle1Link2", "tentacle1Tip", 0.4],
      ["tentacle1Link3", "tentacle1Tip", 0.2],
      ["arm1Link2", "arm1Tip", 0.165],
    ] as const) {
      const state = { [joint]: 90 };
      const origin = animal.port(tip).at;
      const moved = animal.port(tip, state).at;
      const distance = Math.hypot(...moved.map((value, i) => value - origin[i]!));
      assert.ok(Math.abs(distance - length * Math.SQRT2) < 1e-9, joint);
      assert.deepEqual(animal.port("tentacle2Tip", state), animal.port("tentacle2Tip"));
    }
  });
});

test("the landing frame follows its width while the key retracts flush into its own hole", () => {
  const lift = (frame: number, buttonGap: number) => AutoMovieArchetypeElevator.part({
    frame, buttonGap, callButton: 0.035, stationWidth: 0.045, callTravel: 0.003,
    panel: { floors: 3, lowest: 1, pitch: 0.08, button: 0.03, travel: 0.004 },
  });
  const fixture = openPartFixture({
    narrow: lift(0.03, 0.001), wide: lift(0.06, 0.004), broken: lift(0.03, 0.006),
  });
  try {
    for (const [id, width] of [["narrow", 0.03], ["wide", 0.06]] as const) {
      const model = requireArchetypeFixture(fixture.compiler.parts.appearance(id));
      const jamb = model.parts.filter(({ id }) => id.includes("frame-left"));
      const { min, max } = AutoMovieGeometryModel.restExtent(jamb);
      assert.ok(Math.abs(max.x - min.x - width) < 1e-9);
      const call = fixture.port(id, "call");
      const down = fixture.port(id, "call", { call: 0.003 });
      assert.ok(Math.abs(call.at[2] - down.at[2] - 0.003) < 1e-9);
      const station = model.parts.filter(({ id }) => id.includes("call-station"));
      assert.ok(Math.abs(AutoMovieGeometryModel.restExtent(station).max.z - down.at[2]) < 1e-8);
      assert.deepEqual(fixture.port(id, "floorButton2"), fixture.port(id, "floorButton2", { call: 0.003 }));
    }
    assert.deepEqual(fixture.port("narrow", "entrance"), fixture.port("wide", "entrance"));
    const broken = fixture.compiler.parts.appearance("broken");
    if (broken.success) assert.fail("A 47 mm opening exceeds the 45 mm faceplate");
    assert.ok(broken.errors.some(({ path }) => path.includes("call-station")), JSON.stringify(broken.errors));
    assert.ok(broken.value?.parts.some(({ id }) => id.includes("frame-left")));
  } finally {
    fixture.close();
  }
});

test("a multi-use cart checks the horse's published height interval", () => {
  const horse = (inches: number) => AutoMovieArchetypeHorseCart.part({
    model: "multiUse",
    animal: { ...CART_INPUTS.cart.animal, dimensions: { withersHeight: inches * 0.0254 } },
  });
  const fixture = openPartFixture({ short: horse(57), low: horse(58), high: horse(67), tall: horse(68) });
  try {
    const { parts } = fixture.compiler;
    for (const id of ["low", "high"]) requireArchetypeFixture(parts.appearance(id));
    for (const id of ["short", "tall"]) {
      const result = parts.appearance(id);
      if (result.success) assert.fail(id);
      assert.equal(result.errors.length, 1);
      assert.match(result.errors[0]!.path, /withersHeight/);
      assert.ok(result.value?.parts.length);
    }
  } finally {
    fixture.close();
  }
});

test("the ship's wheel and rudder read the same travel as their steering table", () => {
  readPart(AutoMovieArchetypeScenicShip.part({ kind: "squareSail", wheelTurn: 360, rudderTurn: 24 }), (ship) => {
    for (const [wheel, rudder] of [[-360, -24], [90, 6], [360, 24]] as const)
      assert.ok(Math.abs(ship.follows("rudder", "helmWheel", wheel) - rudder) < 1e-9);
    ship.refuses({ helmWheel: 361 }, { helmWheel: -361 });
  });
});
