import { AutoMovieGeometryModel } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeCar } from "./AutoMovieArchetypeCar";

test("car model selection rejects a saloon catalogue row on a van", () => {
  refusePart(AutoMovieArchetypeCar.part({ kind: "van", model: "corolla" }), /model|corolla/);
});

test("car finishes reach their named components without bleeding between materials", () => {
  const colors = {
    body: "#a61910", doors: "#4b5210", seats: "#163cd1", glass: "#335672", tyres: "#101022",
    engine: "#f29624", metal: "#bbbbc4", trim: "#464a56", column: "#312d3f", buckleButtons: "#fd5414",
  };
  const fixture = openPartFixture({
    painted: AutoMovieArchetypeCar.part({
      colors, cockpit: { transmission: "manual", start: "key", parkingBrake: "lever" },
    }),
  });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.model.product(
      { type: "reference", target: "part-model", id: "painted" }, { type: "scene" },
    ));
    const materials = new Map(scene.materials.map((material) => [material.id, material.baseColor.hex]));
    const color = (solid: string) => {
      const finishes = new Set(scene.parts
        .filter(({ id }) => id.includes(solid))
        .map(({ material }) => material && materials.get(material)));
      assert.equal(finishes.size, 1, solid);
      return [...finishes][0];
    };
    const expected = {
      "body-roof": colors.body, "bonnet-lid": colors.body, "driverDoor-panel": colors.doors,
      "passengerWindow-glass": colors.glass, "body-windshield": colors.glass,
      "body-driverCushion": colors.seats, "passengerSeatBack-back": colors.seats,
      "body-engine": colors.engine, "body-steeringColumn": colors.column,
      "frontLeftSpin-tyre": colors.tyres, "rearRightSpin-tyre": colors.tyres,
      "frontLeftSpin-hub": colors.metal, "gearSelector-lever": colors.metal,
      "wheel-rim": colors.trim, "clutchPedal-pad": colors.trim, "body-console": colors.trim,
      "driverSeatbeltRelease-button": colors.buckleButtons, "rearRightSeatbeltRelease-button": colors.buckleButtons,
      "wheel-spoke": colors.metal,
    };
    assert.deepEqual(Object.fromEntries(Object.keys(expected).map((key) => [key, color(key)])), expected);
  } finally {
    fixture.close();
  }
});

test("car roof, seats, bonnet and lamps take independent build dimensions", () => {
  const build = {
    sheet: { ...AutoMovieArchetypeCar.BUILD.sheet, roof: 0.06, floor: 0.09, pane: 0.007, wall: 0.08 },
    seat: { ...AutoMovieArchetypeCar.BUILD.seat, width: 0.46, depth: 0.52, cushion: 0.14, backHeight: 0.65, backDepth: 0.08 },
    bonnet: { ...AutoMovieArchetypeCar.BUILD.bonnet, lid: 0.025, inset: 0.04 },
    boot: { ...AutoMovieArchetypeCar.BUILD.boot, sedanLid: 0.035, hatchLid: 0.045, inset: 0.03 },
    lamps: { ...AutoMovieArchetypeCar.BUILD.lamps, head: { width: 0.24, height: 0.5 }, front: 0.06, margin: 0.04, proud: 0.008 },
  };
  const sizes = {
    build, width: 1.8, height: 1.5, floorHeight: 0.3, beltHeight: 1, bonnetDrop: 0.1, bumperTop: 0.5,
    wheelbase: 2.8, length: 4.6, frontOverhang: 0.9, doorAxle: 0.6,
  };
  const fixture = openPartFixture({ sedan: AutoMovieArchetypeCar.part(sizes), hatch: AutoMovieArchetypeCar.part({ ...sizes, kind: "hatchback" }) });
  try {
    const scene = requireArchetypeFixture(fixture.compiler.parts.appearance("sedan"));
    const bounds = (key: string) => AutoMovieGeometryModel.restExtent(
      scene.parts.filter(({ id }) => id.endsWith(key)),
    );
    const size = (key: string) => {
      const { min, max } = bounds(key);
      return [max.x - min.x, max.y - min.y, max.z - min.z] as const;
    };
    assertNear(bounds("body-roof").min.y, 1.44, "roof lining");
    assertNear(bounds("body-floor").min.y, 0.21, "underbody");
    assertTriple(size("body-windshield"), [1.64, 0.44, 0.007], "glass between the walls");
    assertTriple(size("body-driverCushion"), [0.46, 0.14, 0.52], "cushion");
    assertTriple(size("driverSeatBack-back"), [0.46, 0.65, 0.08], "backrest");
    assertTriple(size("bonnet-lid"), [1.72, 0.025, 1.5], "bonnet");
    assertNear(fixture.port("sedan", "bootGrip").at[1], 0.965, "sedan lid below belt");
    assertNear(fixture.port("hatch", "bootGrip").at[1], 1.455, "hatch below roof");
    for (const [side, sign] of [["Left", 1], ["Right", -1]] as const) {
      const key = "body-headlamp" + side;
      assertTriple(size(key), [0.24, 0.2, 0.008], key);
      const { min, max } = bounds(key);
      assertTriple([(min.x + max.x) / 2, min.y, max.z], [sign * 0.68, 0.6, 2.308], key);
    }
  } finally {
    fixture.close();
  }
});

test("car cargo doors and tailgate stop at the angles of their separate fittings", () => {
  const build = { opening: { cargoDoors: 120, tailgate: 60 }, sheet: { ...AutoMovieArchetypeCar.BUILD.sheet, wall: 0.1 } };
  readPart(AutoMovieArchetypeCar.part({ build, kind: "pickup", bedDepth: 0.5 }), (truck) => {
    for (const tailgate of [0, 30, 60]) {
      const angle = tailgate * Math.PI / 180;
      truck.shifts("tailgateGrip", { tailgateRelease: 1, tailgate },
        [0, 0.5 * (Math.cos(angle) - 1), -0.5 * Math.sin(angle)]);
    }
    truck.refuses({ tailgateRelease: 1, tailgate: 60.1 });
    truck.omits("cargoLeftDoor", "cargoRightDoor");
  });
  readPart(AutoMovieArchetypeCar.part({ build, kind: "van", width: 2, drive: "right" }), (van) => {
    for (const [door, sign] of [["cargoLeftDoor", 1], ["cargoRightDoor", -1]] as const) {
      const release = door + "Release";
      for (const turn of [0, 60, 120]) {
        const angle = turn * Math.PI / 180;
        const state = { [release]: 1, [door]: turn };
        van.shifts(door + "Grip", state, [sign * 0.81 * (1 - Math.cos(angle)), 0, -0.81 * Math.sin(angle)]);
        van.shifts("cargo", state, [0, 0, 0]);
      }
      van.refuses({ [release]: 1, [door]: 120.1 });
    }
    van.omits("tailgate");
    assertNear(van.port("slidingAperture").at[0], 1, "kerb side");
  });
});
