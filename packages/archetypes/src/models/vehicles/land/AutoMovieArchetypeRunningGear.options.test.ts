import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { readTreads } from "../../../internal/test/equipment-parts/readTreads";
import { AutoMovieArchetypeBicycle as Bicycle } from "./AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeCarriage as Carriage } from "./AutoMovieArchetypeCarriage";
import { AutoMovieArchetypeCart as Cart } from "./AutoMovieArchetypeCart";
import { AutoMovieArchetypeChariot as Chariot } from "./AutoMovieArchetypeChariot";
import { AutoMovieArchetypeHorseCart as HorseCart } from "./AutoMovieArchetypeHorseCart";
import { AutoMovieArchetypeLimber as Limber } from "./AutoMovieArchetypeLimber";
import { AutoMovieArchetypeMotorcycle as Motorcycle } from "./AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypePram as Pram } from "./AutoMovieArchetypePram";
import { AutoMovieArchetypeRickshaw as Rickshaw } from "./AutoMovieArchetypeRickshaw";
import { AutoMovieArchetypeWagon as Wagon } from "./AutoMovieArchetypeWagon";
import { AutoMovieArchetypeWheelchair as Wheelchair } from "./AutoMovieArchetypeWheelchair";

function checkWheels(
  part: IAutoMoviePartAssembly,
  wheels: readonly string[],
  spokes: number,
  options: { color?: string; stays?: number } = {},
): void {
  const fixture = openPartFixture({ vehicle: part });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "vehicle" }, { type: "scene" },
    ));
    const colors = new Map(scene.materials.map((material) => [material.id, material.baseColor.hex]));
    for (const wheel of wheels) {
      const rods = scene.parts.filter(({ id }) => id.includes(wheel + "Spin-spoke"));
      assert.equal(rods.length, spokes, wheel);
      if (options.color)
        for (const rod of rods) assert.equal(rod.material && colors.get(rod.material), options.color, rod.id);
      if (options.stays !== undefined)
        assert.equal(scene.parts.filter(({ id }) => id.includes(wheel + "Spin-stay")).length, options.stays);
    }
  } finally {
    fixture.close();
  }
}

const pair = ["left", "right"];
const twoAxles = ["rearLeft", "rearRight", "frontLeft", "frontRight"];
for (const [name, make, wheels] of [
  ["horse cart", HorseCart.part, pair],
  ["chariot", Chariot.part, pair],
  ["rickshaw", Rickshaw.part, pair],
  ["limber", Limber.part, pair],
  ["wagon", Wagon.part, twoAxles],
  ["carriage", Carriage.part, twoAxles],
] as const)
  test(`running gear on the ${name} takes its tyre material and spoke count on every axle`, () => {
    const part = make({ spokes: 9, materials: { tyre: "rubber", axle: "ash" }, colors: { paint: "#913765" } });
    checkWheels(part, wheels, 9, { color: "#913765" });
    const treads = readTreads(part);
    assert.deepEqual(treads.map(({ material }) => material), wheels.map(() => "rubber"));
    refusePart(make({ spokes: 2 }), /spokes/);
  });

const paint = "#913765";
const wheelOptions = { spokes: 9, colors: { paint } };
for (const [name, create, axles] of [
  ["horse cart", () => HorseCart.create({ ...HorseCart.REFERENCE, ...wheelOptions }, 1), [""]],
  ["chariot", () => Chariot.create({ ...Chariot.REFERENCE, ...wheelOptions }, 1), [""]],
  ["rickshaw", () => Rickshaw.create({ ...Rickshaw.REFERENCE, ...wheelOptions }, 1), [""]],
  ["limber", () => Limber.create(wheelOptions, 1), [""]],
  ["wagon", () => Wagon.create(wheelOptions, 1), ["front-", "rear-"]],
  ["carriage", () => Carriage.create({ ...Carriage.REFERENCE, ...wheelOptions }, 1), ["front-", "rear-"]],
] as const)
  test(`running gear on the named ${name} model carries nine painted spokes per wheel`, () => {
    const { model } = prepareArchetype(create());
    const colors = new Map(model.materials.map((m) => [m.id, m.baseColor.hex]));
    for (const axle of axles)
      for (const side of ["left", "right"]) {
        const prefix = `${axle}spoke-${side}-`;
        const spokes = model.parts.filter(({ id }) => id.startsWith(prefix));
        assert.equal(spokes.length, 9, prefix);
        for (const spoke of spokes)
          assert.equal(spoke.material && colors.get(spoke.material), paint, spoke.id);
      }
  });

test("running gear refuses a multi-use shaft on the Dennett gig at either public entry", () => {
  const gig = { model: "dennettGig", shaft: "in93" } as const;
  refusePart(HorseCart.part(gig), /shaft|in93/);
  refusePart(Cart.part({ kind: "cart", ...gig }), /shaft|in93/);
});

test("running gear stays put while the longer cart shafts move the coupling four inches", () => {
  const fixture = openPartFixture({
    short: Cart.part({ kind: "cart", model: "multiUse", shaft: "in89" }),
    long: Cart.part({ kind: "cart", model: "multiUse", shaft: "in93" }),
  });
  try {
    const [x, y, z] = fixture.port("short", "coupling").at;
    assertTriple(fixture.port("long", "coupling").at, [x, y, z + 0.1016], "shaft tips");
    for (const site of ["leftTrace", "rightTrace", "seat", "leftSpinMark", "rightSpinMark"])
      assert.deepEqual(fixture.port("long", site), fixture.port("short", site));
  } finally {
    fixture.close();
  }
});

test("running gear on a wheelchair keeps the wheel spokes when the handrim stays disappear", () => {
  for (const handrims of [true, false]) {
    const part = Wheelchair.part({ wheelSpokes: 16, rimStays: handrims ? 5 : 0, handrims });
    checkWheels(part, pair, 16, { stays: handrims ? 5 : 0 });
    readPart(part, (chair) => {
      assert.deepEqual(chair.sites().filter((id) => id.endsWith("RimGrip")),
        handrims ? ["leftRimGrip", "rightRimGrip"] : []);
    });
  }
  refusePart(Wheelchair.part({ handrims: true, rimStays: 0 }), /rimStays/);
  refusePart(Wheelchair.part({ wheelSpokes: 2 }), /wheelSpokes/);
});

test("running gear on the bicycle puts the specified treads under both axles and grips inside the bar", () => {
  const part = Bicycle.part({
    wheelDiameter: 0.68, tyreWidth: 0.03, tyreDepth: 0.025, spokes: 20,
    handlebarWidth: 0.46, build: { grip: 0.1 },
  });
  checkWheels(part, ["front", "rear"], 20);
  const treads = readTreads(part);
  assert.equal(treads.length, 2);
  for (const tread of treads) {
    assertNear(tread.width, 0.03, "tyre width");
    assertNear(tread.radius, 0.34, "rolling radius");
  }
  readPart(part, (bike) => {
    assertNear(bike.port("leftGrip").at[0], 0.18, "left hand");
    assertNear(bike.port("rightGrip").at[0], -0.18, "right hand");
  });
  refusePart(Bicycle.part({ spokes: 2 }), /spokes/);
});

test("running gear on the motorcycle leaves the stated peg clearance on both sides", () => {
  const part = Motorcycle.part({
    kind: "motorcycle", spokes: 8, bodyWidth: 0.36, pegLength: 0.14,
    build: { footrest: { clear: 0.015, depth: 0.055 } },
  });
  checkWheels(part, ["front", "rear"], 8);
  readPart(part, (bike) => {
    assertNear(bike.port("leftFootrest").at[0], 0.265, "left foot");
    assertNear(bike.port("rightFootrest").at[0], -0.265, "right foot");
  });
  refusePart(Motorcycle.part({ kind: "motorcycle", spokes: 2 }), /spokes/);
});

test("running gear on the pram shares its spokes and leaves room beside the push bar", () => {
  const part = Pram.part({
    width: 0.64, wheelWidth: 0.04, grip: 0.03, spokes: 7, build: { beside: 0.025 },
  });
  checkWheels(part, ["frontLeft", "frontRight", "backLeft", "backRight"], 7);
  readPart(part, (pram) => assertNear(pram.port("axleStep").at[0], 0.12, "step on a 480 mm bar"));
  refusePart(Pram.part({ spokes: 2 }), /spokes/);
});
