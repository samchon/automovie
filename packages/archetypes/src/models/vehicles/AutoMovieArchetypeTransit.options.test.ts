import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { readModelAndPart } from "../../internal/test/archetypes/readModelAndPart";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { tallyPartColors } from "../../internal/test/archetypes/tallyPartColors";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeTransitBus } from "./land/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeCableCar } from "./rail/AutoMovieArchetypeCableCar";
import { AutoMovieArchetypeRailCarriage } from "./rail/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform } from "./rail/AutoMovieArchetypeRailPlatform";

test("transit seats reject fractional rows and omit the site when no row is installed", () => {
  const seats = (count: number) => ({
    seatHeight: 0.45, build: { rows: [{ station: 2, count }] },
  });
  assertArchetypeFault(AutoMovieArchetypeRailCarriage.create(seats(1.5)), /rows0/);
  refusePart(AutoMovieArchetypeRailCarriage.part(seats(1.5)), /rows0/);
  readModelAndPart(AutoMovieArchetypeRailCarriage.create(seats(0)), AutoMovieArchetypeRailCarriage.part(seats(0)), ({ model, source }) => {
    assert.equal(model.affordances.some(({ id }) => id === "seat"), false, source);
    assert.ok(model.affordances.some(({ id }) => id === "aisle"), source);
  });
});

test("the last empty stretch leaves its predecessor's aisle seat and the middle doorway active", () => {
  const params = {
    seatHeight: 0.45,
    build: {
      rows: [
        { station: -6, count: 2, side: "far" as const },
        { station: 2, count: 0 },
      ],
      doorways: {
        platform: [{ id: "rearDoor" as const, station: -7 }, { id: "door" as const, station: 1 }],
        far: [],
      },
    },
  };
  readModelAndPart(AutoMovieArchetypeRailCarriage.create(params), AutoMovieArchetypeRailCarriage.part(params), ({ site, source }) => {
    assertNear(site("seat")[2], -6 + AutoMovieArchetypeRailCarriage.BUILD.seat.depth, source);
    for (const name of ["threshold", "doorway"]) assertNear(site(name)[2], 1, source);
  });
});

test("transit bus separates the cab from the aisle and steers to its specified locks", () => {
  const build = {
    floor: 0.38, mass: 12400, width: 2.6, wall: 0.1,
    rows: { street: [-2, 1.2], curb: [0.9], seat: 1 },
  };
  const cab = { across: 0.72, ratio: 16, lock: 32 };
  const bus = (aisleWidth: number) => AutoMovieArchetypeTransitBus.part({
    aisleWidth, build, cab, colors: { seats: "#1a495c", driverSeat: "#986823" },
  });
  const fixture = openPartFixture({ narrow: bus(0.5), wide: bus(0.7) });
  try {
    for (const [id, x] of [["narrow", 0.455], ["wide", 0.555]] as const) {
      assertTriple(fixture.port(id, "seat").at, [x, 0.84, 1.415], id);
      assertTriple(fixture.port(id, "driverSeat").at, [0.72, 1.08, 5.025], "raised cab");
      assertNear(fixture.weigh(id).mass, 12400, id);
      const tally = tallyPartColors(fixture, id);
      assert.equal(tally["#1a495c"], 6);
      assert.equal(tally["#986823"], 2);
      assert.deepEqual(fixture.sites(id).filter((name) => /fareReader|strap|stopButton|overhead/i.test(name)), []);
    }
  } finally {
    fixture.close();
  }
  readPart(bus(0.7), (vehicle) => {
    for (const side of ["Left", "Right"])
      for (const angle of [-512, 256, 512])
        assertNear(vehicle.follows("front" + side + "Wheel", "wheel", angle), angle / 16, side);
    vehicle.refuses({ wheel: -513 }, { wheel: 513 });
    vehicle.omits("stopButton", "strapPendulum1");
  });
  for (const aisle of [0, 2.4]) refusePart(bus(aisle), /aisleWidth/);
});

test("transit bus leaves the sample seat absent when its row is missing", () => {
  const options = {
    aisleWidth: 0.58,
    build: { rows: { street: [-2], curb: [0.9], seat: 1 }, floor: 0.38 },
  };
  readModelAndPart(AutoMovieArchetypeTransitBus.create(options), AutoMovieArchetypeTransitBus.part(options), ({ model, site, source }) => {
    const names = model.affordances.map(({ id }) => id);
    assert.equal(names.includes("seat"), false, source);
    assert.ok(names.includes("driverSeat"), source);
    assertTriple(site("aisle"), [0, 0.38, 0], source);
  });
});

test("transit bus glazing ends at each doorway and the lamps retain linear lens colours", () => {
  const head = { r: 0.1234, g: 0.4567, b: 0.7891 };
  const tail = { unlit: { r: 0.4, g: 0.02, b: 0.01 }, lit: { r: 1, g: 0, b: 0 } };
  const indicator = { unlit: { r: 0.5, g: 0.3, b: 0.01 }, lit: { r: 1, g: 0.5, b: 0 } };
  const options = {
    aisleWidth: 0.58,
    build: {
      doorways: [
        { id: "front", station: 5.05, pole: -1 },
        { id: "rear", station: -1.35, pole: 1 },
      ] as const,
      lamp: {
        width: 0.32, height: 0.15, depth: 0.035, inset: 0.17, above: 0.295, indicator: 0.07,
        beam: { intensity: 15000, range: 80, cone: 30, full: 8 },
        lenses: { head, tail, indicator, share: { tail: 0.25, brake: 0.75 }, roughness: 0.23 },
      },
    },
  };
  readModelAndPart(AutoMovieArchetypeTransitBus.create(options), AutoMovieArchetypeTransitBus.part(options), ({ model, source, outputs }) => {
    const panes = model.parts.filter(({ id }) =>
      source === "create" ? id.startsWith("curb-window-") : id.includes("curbGlass"));
    assert.ok(panes.length > 0, source);
    const posts = model.parts.filter(({ id }) => id.startsWith("curb-post-"));
    const spans = [...panes, ...posts].map((part) => AutoMovieGeometryModel.restExtent([part]));
    for (const [aft, fore] of [[-1.8, -0.9], [4.6, 5.5]] as const) {
      const before = spans.filter(({ min }) => min.z < aft);
      const after = spans.filter(({ min }) => min.z >= aft);
      assertNear(Math.max(...before.map(({ max }) => max.z)), aft, source + " aft glazing");
      assertNear(Math.min(...after.map(({ min }) => min.z)), fore, source + " forward glazing");
    }
    const lenses = model.parts.filter(({ id }) =>
      source === "create" ? id.startsWith("lamp-1-") : id.includes("headlamp"));
    assert.equal(lenses.length, 2, source);
    for (const lens of lenses) {
      const material = model.materials.find(({ id }) => id === lens.material);
      assert.ok(material, lens.id);
      const { r, g, b } = material.baseColor;
      assertTriple([r, g, b], [head.r, head.g, head.b], source);
      assertNear(material.roughness, 0.23, source);
    }
    for (const [name, gain] of [["tailLamps", 0.25], ["brakeLamps", 0.75]] as const) {
      const lamps = outputs.filter(({ channel }) => channel === name);
      assert.ok(lamps.length > 0, name);
      for (const lamp of lamps) assertNear(lamp.factor, gain, name);
    }
  });
});

test("transit platform strip meets the deck at the same edge for both public builders", () => {
  const options = { vehicleWidth: 3, gap: 0.06, strip: 0.4, depth: 2, height: 0.8,
    length: 8, density: 2250 };
  const colors = { strip: "#f3c133", deck: "#545961" };
  for (const create of [AutoMovieArchetypeRailPlatform.create, AutoMovieArchetypeRailCarriage.createPlatform]) {
    const { model, site } = prepareArchetype(create({ build: options, colors }));
    const strip = model.parts.find(({ id }) => id === "platform-edge-strip");
    const deck = model.parts.find(({ id }) => id === "platform-deck");
    assert.ok(strip && deck);
    const paint = new Map(model.materials.map((m) => [m.id, m.baseColor.hex]));
    assert.equal(strip.material && paint.get(strip.material), colors.strip);
    assert.equal(deck.material && paint.get(deck.material), colors.deck);
    const edge = AutoMovieGeometryModel.restExtent([strip]);
    const slab = AutoMovieGeometryModel.restExtent([deck]);
    assertTriple([edge.min.x, edge.max.x, slab.min.x], [1.56, 1.96, 1.96], "model joint");
    assertNear(site("platformEdge").x, 1.56, "boarding");
    assertNear(site("platform").x, 2.56, "platform centre");
    assertNear(model.properties!.mass, 28800, "concrete");
  }
  for (const make of [AutoMovieArchetypeRailPlatform.part, AutoMovieArchetypeRailCarriage.partPlatform]) {
    const platform = make(options);
    const fixture = openPartFixture({ platform });
    try {
      const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("platform"));
      const extent = (solid: string) => AutoMovieGeometryModel.restExtent(
        scene.parts.filter(({ id }) => id.endsWith("body-" + solid)),
      );
      const strip = extent("strip");
      const deck = extent("deck");
      assertTriple([strip.min.x, strip.max.x, deck.min.x], [1.56, 1.96, 1.96], "joint");
      assertTriple(fixture.port("platform", "platformEdge").at, [1.56, 0.8, 0], "boarding");
      assertTriple(fixture.weigh("platform").centre, [2.56, 0.4, 0], "uniform concrete");
      assertNear(fixture.weigh("platform").mass, 28800, "concrete");
    } finally {
      fixture.close();
    }
    refusePart(make({ ...options, strip: 2.01 }), /positive/);
  }
});

test("transit cable cabin carries facing benches and both moving leaves through a shorter swing", () => {
  const part = AutoMovieArchetypeCableCar.part({
    cabinWidth: 2.2, cabinHeight: 2.4, cabinLength: 3, hangerLength: 1.6, hangerDiameter: 0.1,
    doorWidth: 1.2, wall: 0.06, seatHeight: 0.44, seatDepth: 0.48, mass: 760,
    build: { swing: 30, grip: { width: 2, height: 1.6, depth: 3 } },
  });
  readPart(part, (car) => {
    car.spans([-1.1, -4, -1.5], [1.16, 0.08, 1.5]);
    assertNear(car.weigh().mass, 760, "cabin");
    car.stands("frontSeat", [0, -3.5, 0.96]);
    car.stands("rearSeat", [0, -3.5, -0.96]);
    for (const angle of [-30, 0, 30])
      for (const travel of [0, 0.3, 0.6]) {
        const state = { hanger: angle, frontDoor: travel };
        const a = angle * Math.PI / 180;
        for (const [door, z] of [["frontDoorMark", travel], ["rearDoorMark", -travel]] as const)
          assertTriple(car.port(door, state).at, [
            1.16, -2.8 * Math.cos(a) - z * Math.sin(a), -2.8 * Math.sin(a) + z * Math.cos(a),
          ], door);
      }
    car.refuses({ hanger: -30.1 }, { hanger: 30.1 }, { frontDoor: 0.601 });
    car.rejectsDrive({ rearDoor: 0.1 });
  });
});

test("transit wheelsets keep two steel rolling bands per axle at the authored gauge", () => {
  const part = AutoMovieArchetypeRailCarriage.part({
    build: {
      truck: { ...AutoMovieArchetypeRailCarriage.BUILD.truck, gauge: 1.5, wheel: 0.36, tread: 0.12, swing: 8, wheelbase: 2 },
      trucks: [{ id: "frontTruck", station: 6 }, { id: "rearTruck", station: -6 }],
    },
  });
  const axles = [
    ["frontTruckFrontAxle", 7], ["frontTruckRearAxle", 5],
    ["rearTruckFrontAxle", -5], ["rearTruckRearAxle", -7],
  ] as const;
  const names = axles.flatMap(([axle]) => [axle + "LeftRoad", axle + "RightRoad"]);
  const { bands } = requireArchetypeFixture(
    AutoMovieGeometryModel.assemblePart({ id: "rail", root: AutoMovieArchetypePart.use(part) }),
  );
  assert.deepEqual(Object.keys(bands).sort(), names.sort());
  for (const [axle, station] of axles) {
    const left = bands[axle + "LeftRoad"]!;
    const right = bands[axle + "RightRoad"]!;
    assert.equal(left.joint, right.joint);
    for (const [band, x] of [[left, 0.69], [right, -0.81]] as const) {
      const origin = band.restFrame.translation;
      assertTriple([origin.x, origin.y, origin.z], [x, 0.36, station], axle);
      assertNear(band.radius, 0.36, axle);
      assertNear(band.interval[0], 0, axle);
      assertNear(band.interval[1], 0.12, axle);
      assert.equal(band.material, "steel");
    }
  }
  readPart(part, (car) => {
    for (const [axle, z] of axles)
      assertTriple(car.port(axle + "Mark", { [axle]: 90 }).at, [0.75, 0, z], axle);
    car.refuses({ frontTruck: -8.01 }, { rearTruck: 8.01 });
  });
});
