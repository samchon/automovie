import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePart, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readObjects } from "../../internal/test/parts/readObjects";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeHelicopter } from "./AutoMovieArchetypeHelicopter";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function read(part: IAutoMoviePart | IAutoMoviePartUse) {
  const product = readPartProducts(compiler, part);
  assert.deepEqual(product.errors, []);
  assert.ok(product.ports?.base, "base port");
  assert.ok(product.bounds !== null, "bounds");
  return product;
}

test("Helicopter declares cabin doors, flight controls, rotors and mass", () => {
  const product = read(AutoMovieArchetypeHelicopter.part());
  for (const id of ["mainRotor", "tailRotor", "cyclicPitch", "cyclicRoll", "leftCollective", "rightCollective", "leftPedal", "rightPedal", "leftFrontDoor", "rightRearDoor"]) {
    assert.ok(product.controls !== null && id in product.controls, `control ${id}`);
  }
  for (const id of ["cabin", "leftFrontSeat", "rightRearSeat", "leftCyclicGrip", "rightCollectiveGrip", "leftSkid", "rightSkid", "tail"]) {
    assert.ok(product.sites?.some((site) => site.id === id), `site ${id}`);
  }
  assert.ok((product.weight?.mass ?? 0) > 0, "positive mass");
});

test("Helicopter responds to length and binds symbolic length", () => {
  const base = read(AutoMovieArchetypeHelicopter.part());
  const numeric = read(AutoMovieArchetypeHelicopter.part({ length: 12.5 }));
  const symbolic = read(AutoMovieArchetypePart.use(
    AutoMovieArchetypeHelicopter.part({ length: { dimension: "outer" } }),
    { draw: { family: "wrapper", units: { outer: "m" }, fixed: { outer: 12.5 } } },
  ));
  const delta = Math.abs(base.bounds!.size.x - numeric.bounds!.size.x)
    + Math.abs(base.bounds!.size.y - numeric.bounds!.size.y)
    + Math.abs(base.bounds!.size.z - numeric.bounds!.size.z);
  assert.ok(delta > 1e-6, "bounds change");
  for (const axis of ["x", "y", "z"] as const) {
    assert.ok(Math.abs(symbolic.bounds!.size[axis] - numeric.bounds!.size[axis]) < 1e-9, axis);
  }
});

test("Helicopter forwards faulty width to the compiler", () => {
  assert.ok(readPartProducts(compiler, AutoMovieArchetypeHelicopter.part({ width: -1 })).errors.length > 0);
});

for (const blades of [3, 4])
  test(`Helicopter keeps the geared shaft directions with ${blades} main blades`, () => {
    const helicopter = AutoMovieArchetypeHelicopter.part({
      build: { mainRotor: { blades }, tailRotor: { blades: 2, gearing: 6 } },
    });
    const rest = read(helicopter);
    // A half-turn phase for an odd blade count cannot reverse just one geared shaft.
    assert.ok(!rest.symmetries?.some(({ id }) => id === "sides"));
    for (const [prefix, count] of [["mainBlade", blades], ["tailBlade", 2]] as const)
      assert.deepEqual(Object.keys(rest.ports!).filter((key) => key.startsWith(prefix) && key.endsWith("Tip")).sort(),
        Array.from({ length: count }, (_, i) => prefix + i + "Tip"));
    for (const name of ["mainRotor", "tailRotor", "leftPedal", "rightPedal", "cyclicRoll", "cyclicPitch", "leftCollective", "rightCollective"]) {
      assert.ok(Object.hasOwn(rest.controls!, name), name);
      assert.equal(rest.controls![name], 0, name);
    }
    readObjects({ helicopter }, ({ port }) => {
      assertTriple(port("helicopter", "joint:mainRotor").out, [0, 1, 0], "upright");
      assertTriple(port("helicopter", "joint:tailRotor").out, [1, 0, 0], "lateral");
    });
    for (const mainRotor of [10, 20]) {
      const moved = readPartProducts(compiler, helicopter, { mainRotor });
      assert.deepEqual(moved.errors, []);
      assert.equal(moved.controls!.mainRotor, mainRotor);
      assertNear(moved.controls!.tailRotor!, 6 * mainRotor, "tail gearing");
      for (const id of ["mainBlade0Tip", "tailBlade0Tip"])
        assert.notDeepEqual(moved.ports![id]!.xyz, rest.ports![id]!.xyz);
    }
  });

for (const row of ["Front", "Rear"])
  for (const side of ["left", "right"])
    test(`Helicopter releases only the ${side} ${row} door`, () => {
      const helicopter = AutoMovieArchetypeHelicopter.part();
      const door = side + row + "Door";
      const other = (side === "left" ? "right" : "left") + row + "Door";
      const state = { [door]: 20, [door + "Release"]: 1 };
      const rest = read(helicopter);
      assert.ok(Object.hasOwn(rest.controls!, door));
      assert.equal(rest.controls![door], 0);
      const moved = readPartProducts(compiler, helicopter, state);
      assert.deepEqual(moved.errors, []);
      assert.equal(moved.controls![door], 20);
      assert.equal(moved.controls![other], 0);
      readObjects({ helicopter }, ({ site }) => {
        assert.notDeepEqual(site("helicopter", door + "Grip", state).at, site("helicopter", door + "Grip").at);
        assert.deepEqual(site("helicopter", other + "Grip", state).at, site("helicopter", other + "Grip").at);
        const [x, y, z] = site("helicopter", "left" + row + "Seat").at;
        assertTriple(site("helicopter", "right" + row + "Seat").at, [-x, y, z], "paired seats");
      });
    });

test("Helicopter moves the paired pedals oppositely and raises both collectives", () => {
  const helicopter = AutoMovieArchetypeHelicopter.part();
  const state = { leftPedal: 0.02, rightCollective: 10 };
  const moved = readPartProducts(compiler, helicopter, state);
  assert.deepEqual(moved.errors, []);
  for (const side of ["left", "right"]) {
    assertNear(moved.controls![side + "Pedal"]!, 0.02, side);
    assertNear(moved.controls![side + "Collective"]!, 10, side);
  }
  readObjects({ helicopter }, ({ site }) => {
    for (const [pedal, sign] of [["Left", 1], ["Right", -1]] as const) {
      const name = "leftSeat" + pedal + "Pedal";
      const [x, y, z] = site("helicopter", name).at;
      assertTriple(site("helicopter", name, state).at, [x, y, z + sign * 0.02], name);
    }
  });
});

for (const id of ["mainRotor", "tailRotor", "cyclicPitch", "cyclicRoll", "leftCollective", "rightCollective",
  "leftPedal", "rightPedal", "leftFrontDoor", "rightFrontDoor", "leftRearDoor", "rightRearDoor"])
  test(`Helicopter publishes ${id} at numeric zero without commands`, () => {
    const neutral = read(AutoMovieArchetypeHelicopter.part());
    assert.ok(Object.hasOwn(neutral.controls!, id), id);
    assert.equal(neutral.controls![id], 0, id);
  });

for (const sign of [-1, 1])
  test(`Helicopter cyclic response has the expected sense for sign ${sign}`, () => {
    const helicopter = AutoMovieArchetypeHelicopter.part();
    const pitch = { cyclicPitch: sign * 10 };
    const roll = { cyclicRoll: sign * 10 };
    for (const state of [pitch, roll]) {
      const moved = readPartProducts(compiler, helicopter, state);
      assert.deepEqual(moved.errors, []);
      for (const [id, value] of Object.entries(state)) assert.equal(moved.controls![id], value);
    }
    readObjects({ helicopter }, ({ site }) => {
      for (const [id, side] of [["leftCyclicGrip", 1], ["rightCyclicGrip", -1]] as const) {
        const [, y, z] = site("helicopter", id).at;
        assert.ok(sign * (site("helicopter", id, pitch).at[2] - z) > 0);
        assert.ok(side * sign * (site("helicopter", id, roll).at[1] - y) < 0);
      }
    });
  });
