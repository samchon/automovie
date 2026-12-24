import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { readRunningGear } from "../../internal/test/archetypes/readRunningGear";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const location = {
  file: "src/executable/cases/passengerVehicleModels.test.ts",
  line: 14,
  column: 18,
} as const;

const near = (
  actual: number,
  expected: number,
  label: string,
  within: number = 1e-9,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${label}: ${actual} is not ${expected}`,
  );

function build(declaration: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent", "pose", "state"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  const affordance = (id: string) =>
    model.affordances.find((contact) => contact.id === id)!;
  return { publication, model, reader, affordance };
}

// New Flyer's Xcelsior 40-foot figures, inches: 102 wide, 482 long over the
// body, a 14-inch floor and 95 inches of headroom.
describe("a transit bus", (): void => {
  const HALF_WIDTH: number = 51 * INCH;
  const FLOOR: number = 14 * INCH;
  const buildBus = (seed: number) =>
    build(AutoMovieArchetypeTransitBus.create({ location }, seed));
  const bus = build(
    AutoMovieArchetypeTransitBus.create({ location, aisleWidth: 0.59 }),
  );

  test("weighs 27,750 lb and lays its aisle the length of the floor", (): void => {
    near(
      bus.model.properties!.mass,
      27_750 * AutoMovieArchetypeUnits.POUND,
      "mass",
      1e-6,
    );
    const aisle = bus.affordance("aisle");
    near(aisle.width!, 0.59, "width");
    // The floor between the two 70 mm end walls.
    near(aisle.depth!, 2 * 241 * INCH - 0.14, "depth");
    near(aisle.frame.translation.y, FLOOR, "height");
  });

  test("reports an aisle left without a width or a seed", (): void => {
    const faulty = compiler.model.compile(
      AutoMovieArchetypeTransitBus.create({ location }),
    );
    const faults = requireDrawnFaults(faulty);
    assert.ok(faults.some(({ segments }) => segments.includes("aisleWidth")));
  });

  test("draws the aisle within the brochure's 559 to 610 mm and keeps the doors", (): void => {
    const widths = new Set<number>();
    for (let seed: number = 1; seed <= 24; ++seed) {
      const drawn = buildBus(seed);
      const width: number = drawn.affordance("aisle").width!;
      assert.ok(width >= 0.559 && width <= 0.61, `${seed}: ${width}`);
      near(width, drawn.model.dimensions.aisleWidth!, `${seed} dimension`);
      widths.add(width);
      for (const id of [
        "frontDoorway",
        "rearDoorway",
        "frontThreshold",
        "rearThreshold",
        "frontGrabRail",
        "rearGrabRail",
      ] as const)
        assert.deepEqual(
          drawn.affordance(id).frame,
          bus.affordance(id).frame,
          `${seed} ${id}`,
        );
    }
    assert.ok(widths.size > 1, "no seed varies the aisle");
    near(
      buildBus(31).model.dimensions.aisleWidth!,
      buildBus(31).model.dimensions.aisleWidth!,
      "",
    );
  });

  test("opens both curbside doorways with a leading leaf and a follower one to one", (): void => {
    for (const [door, z] of [
      ["front", 5.05],
      ["rear", -1.35],
    ] as const) {
      const doorway = bus.affordance(`${door}Doorway`);
      near(doorway.width!, 0.9, `${door} width`);
      near(doorway.height!, 2.06, `${door} height`);
      near(doorway.frame.translation.x, -HALF_WIDTH, `${door} side`);
      near(doorway.frame.translation.y, FLOOR, `${door} sill`);
      near(doorway.frame.translation.z, z, `${door} station`);
      const leader = bus.affordance(`${door}Door`);
      assert.equal(leader.travel, 0.45);
      assert.equal(leader.follows, undefined);
      const follower = bus.affordance(`${door}DoorFollower`);
      assert.equal(follower.travel, 0.45);
      assert.deepEqual(follower.follows, {
        type: "ratio",
        id: `${door}Door`,
        ratio: 1,
      });
      const threshold = bus.affordance(`${door}Threshold`);
      assert.ok(threshold.width! >= 0.32, `${door} threshold width`);
      near(threshold.depth!, 0.9, `${door} threshold depth`);
      near(threshold.frame.translation.y, FLOOR, `${door} threshold height`);
      near(threshold.frame.translation.z, z, `${door} threshold station`);
    }
  });

  test("stands an upright 1 3/8 in pole beyond each doorway, clear of the aisle and the route", (): void => {
    for (const [door, z] of [
      ["front", 5.05 - 0.63],
      ["rear", -1.35 + 0.63],
    ] as const) {
      const rail = bus.affordance(`${door}GrabRail`);
      assert.equal(rail.kind, "bar");
      near(rail.aperture!, 1.375 * INCH, `${door} diameter`);
      near(rail.length!, 95 * INCH, `${door} length`);
      near(rail.frame.translation.x, -0.63, `${door} x`);
      near(rail.frame.translation.y, FLOOR + (95 * INCH) / 2, `${door} y`);
      near(rail.frame.translation.z, z, `${door} z`);
      near(
        AutoMovieGeometryTransform.axis(rail.frame, "x").y,
        1,
        `${door} upright`,
      );
    }
  });

  test("faces its seat forward 0.46 m over the floor, outside the aisle", (): void => {
    const seat = bus.affordance("seat");
    assert.ok(
      seat.frame.translation.x - seat.width! / 2 >=
        bus.affordance("aisle").width! / 2 - 1e-6,
      "in the aisle",
    );
    near(seat.frame.translation.y, FLOOR + 0.46, "height");
    near(AutoMovieGeometryTransform.axis(seat.frame, "z").z, 1, "forward");
  });

  test("steers both front wheels about one centre and turns within the maker's 44 ft", (): void => {
    const sheet = readRunningGear(compiler, bus.publication);
    assert.ok(sheet.type === "ackermann");
    near(sheet.wheelbase, 283.75 * INCH, "wheelbase");
    assert.deepEqual(
      sheet.wheels.map(({ spin, steer }) => [spin, steer]),
      [
        ["frontLeftSpin", "frontLeftWheel"],
        ["frontRightSpin", "frontRightWheel"],
        ["rearLeftSpin", undefined],
        ["rearRightSpin", undefined],
      ],
    );
    const { state } = requireArchetypeFixture(
      bus.reader.read({ type: "state", state: { wheel: [sheet.lock] } }),
    );
    // Where each front wheel's axle meets the rear axle's line, left of the middle.
    const centre = (id: "frontLeftWheel" | "frontRightWheel"): number =>
      bus.affordance(id).frame.translation.x +
      sheet.wheelbase / Math.tan((state[id]![0]! * Math.PI) / 180);
    // The table between two rows is straight.
    near(centre("frontLeftWheel"), centre("frontRightWheel"), "one centre", 0.01);
    // The body with its 5 in bumper, from the rear axle to its front corner.
    const ahead: number = sheet.rear + 246 * INCH;
    const corner: number = Math.hypot(
      centre("frontLeftWheel") + HALF_WIDTH,
      ahead,
    );
    // The brochure rounds to a foot.
    near(corner, 44 * 12 * INCH, "turning radius", 6 * INCH);
  });

  test("keeps every outer deck strip clear of the tyres under a deck laid end to end", (): void => {
    const strips = bus.model.parts.filter(({ id }) =>
      id.startsWith("deck-edge-"),
    );
    assert.ok(strips.length > 0, "no strips");
    for (const { id } of strips) {
      const strip = archetypeExtent(bus.reader, "z", [id]);
      for (const tyre of ["tyre-front-1", "tyre-rear-1"]) {
        const wheel = archetypeExtent(bus.reader, "z", [tyre]);
        assert.ok(
          strip.high <= wheel.low + 1e-9 || strip.low >= wheel.high - 1e-9,
          `${id} ${tyre}`,
        );
      }
    }
    const deck = archetypeExtent(bus.reader, "z", ["deck"]);
    near(deck.high - deck.low, 2 * 241 * INCH, "deck length");
  });
});

describe("a rail carriage", (): void => {
  test("seats at its authored height or draws 17 to 19 inches, keeping its contacts", (): void => {
    const plain = build(
      AutoMovieArchetypeRailCarriage.create({ location, seatHeight: 0.45 }),
    );
    near(plain.model.dimensions.seatHeight!, 0.45, "authored");
    const heights = new Set<number>();
    for (const seed of [31, 32, 33]) {
      const drawn = build(
        AutoMovieArchetypeRailCarriage.create({ location }, seed),
      );
      const height: number = drawn.model.dimensions.seatHeight!;
      assert.ok(height >= 17 * INCH && height <= 19 * INCH, `${seed}`);
      heights.add(height);
      assert.deepEqual(
        drawn.model.affordances.map(({ id }) => id),
        plain.model.affordances.map(({ id }) => id),
      );
    }
    assert.ok(heights.size > 1, "no seed varies the seat");
    for (const seatHeight of [undefined, 16 * INCH, 0.5]) {
      const faulty = compiler.model.compile(
        AutoMovieArchetypeRailCarriage.create({ location, seatHeight }),
      );
      const faults = requireDrawnFaults(faulty, `${seatHeight}`);
      assert.ok(
        faults.some(({ segments }) => segments.includes("seatHeight")),
        `${seatHeight} names seatHeight`,
      );
    }
  });

  test("weighs its platform as concrete at 2400 kg per cubic metre", (): void => {
    const platform = build(
      AutoMovieArchetypeRailCarriage.createPlatform({ location }),
    );
    near(
      platform.model.properties!.mass,
      2400 *
        (11 * 0.3048) *
        (75 * 0.3048) *
        AutoMovieArchetypeRailCarriage.REFERENCE.floor,
      "mass",
      1e-6,
    );
  });
});
