import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { CAR_INPUTS } from "../../../executable/cases/internal/CAR_INPUTS";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeCar } from "./AutoMovieArchetypeCar";
import { requireDrawnFaults } from "../../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

function build(seatHeight: number, seatAft: number, pedalPlane: number) {
  return compiler.model.compile(AutoMovieArchetypeCar.create({
    ...CAR_INPUTS.sedan,
    kind: "sedan", model: "corolla", seatHeight, seatAft, pedalPlane,
  }, 3));
}

describe("AutoMovieArchetypeCar seat geometry", () => {
  test("keeps the independently measured pedal angle and seat setback for both packages", () => {
    const low = requireArchetypeFixture(build(0.2, 0.89, 68)).model;
    const high = requireArchetypeFixture(build(0.4, 0.79, 46)).model;
    assert.equal(low.dimensions.seatAft, 0.89);
    assert.equal(high.dimensions.seatAft, 0.79);
    assert.equal(low.dimensions.pedalPlane, 68);
    assert.equal(high.dimensions.pedalPlane, 46);
    const wheel = (car: typeof low) =>
      car.affordances.find(({ id }) => id === "wheel")!.frame.translation.z;
    assert.ok(Math.abs(wheel(low) - wheel(high) - 0.1) <= 1e-9);
  });

  test("builds seats whose backs do not recline without a reclining hinge", () => {
    const fixed = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeCar.create({
      ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla", recline: 0,
    }, 3))).model;
    assert.ok(fixed.affordances.some(({ id }) => id === "driverSeat"));
    assert.ok(!fixed.affordances.some(({ id }) => id === "driverSeatBack"));
  });

  test("builds what its author states over the common build", () => {
    const car = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeCar.create({
      ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla",
      build: { door: { ...AutoMovieArchetypeCar.BUILD.door, panel: 0.07 } },
    }, 3)));
    const reader = requireArchetypeFixture(compiler.model.prepare(car, { tables: ["extent"], sites: [] }));
    const door = requireArchetypeFixture(reader.read({
      type: "extent", parts: ["door-driver", "door-frame-driver", "door-skin-driver"], state: {}, along: { x: 1, y: 0, z: 0 },
    }));
    assert.ok(Math.abs(door.max - door.min - 0.07) <= 1e-9);
  });

  test("paints each part in its author's color", () => {
    const declaration = AutoMovieArchetypeCar.create({
      ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla",
      colors: { body: "#a83c32", doors: "#124155" },
    }, 3);
    const color = (id: string) => declaration.parts.find((part) => part.id === id)!.color;
    assert.equal(color("roof"), "#a83c32");
    assert.equal(color("bonnet-lid"), "#a83c32");
    assert.equal(color("door-driver"), "#124155");
    assert.equal(color("cushion-driver"), AutoMovieArchetypeCar.COLORS.seats);
  });

  test("leaves the room under the bonnet empty without an engine", () => {
    const electric = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypeCar.create({
      ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla", engine: false,
    }, 3))).model;
    assert.ok(!("engine" in electric.masses));
    assert.ok("firewall" in electric.masses);
    assert.ok(electric.affordances.some(({ id }) => id === "bonnet"));
  });

  test("requires both equipment measurements and reports each that is not above zero", () => {
    const invalid = build(0.2, 0, -1);
    assert.ok(!invalid.success);
    for (const key of ["seatAft", "pedalPlane"])
      assert.ok(invalid.errors.some(({ segments }) => segments.includes(key)));
    // Simulate an untyped caller that leaves both measurements out.
    const params = { ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla" } as const;
    for (const key of ["seatAft", "pedalPlane"]) Reflect.deleteProperty(params, key);
    const missing = compiler.model.compile(AutoMovieArchetypeCar.create({
      ...params,
    }, 3));
    const faults = requireDrawnFaults(missing);
    for (const key of ["seatAft", "pedalPlane"])
      assert.ok(faults.some(({ segments }) => segments.includes(key)));
  });
});

for (const [model, seed] of [
  ["corolla", 3],
  ["camry", 5],
] as const)
  test(`bumper follows the shell width with the bonnet raised (${model})`, () => {
    const params = { ...CAR_INPUTS.sedan, kind: "sedan", model } as const;
    const low = AutoMovieArchetypeCar.create({ ...params, detail: "low" }, seed);
    assert.deepEqual(low, AutoMovieArchetypeCar.create(params, seed));
    const high = AutoMovieArchetypeCar.create({ ...params, detail: "high" }, seed);
    assertArchetypeDetail(low, high, [{ bonnetRelease: [1], bonnet: [26] }, { bonnetRelease: [1], bonnet: [52] }]);
    const { dimensions, parts } = prepareArchetype(high).model;
    const geometry = parts.find(({ id }) => id === "bumper")!.geometry;
    assert.ok(geometry.type === "mesh");
    const values = Array.from(geometry.mesh.positions).filter((_, i) => i % 3 === 0);
    const span: number = Math.max(...values) - Math.min(...values);
    assert.ok(Math.abs(span - (dimensions.width!)) <= 1e-12);
  });
