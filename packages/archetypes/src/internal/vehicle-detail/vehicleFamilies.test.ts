import type { IAutoMovieModelDeclaration, IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AIR_INPUTS } from "../../executable/cases/internal/AIR_INPUTS";
import { CAR_INPUTS } from "../../executable/cases/internal/CAR_INPUTS";
import { MOTORCYCLE_INPUTS } from "../../executable/cases/internal/MOTORCYCLE_INPUTS";
import { PRAM_INPUTS } from "../../executable/cases/internal/PRAM_INPUTS";
import { WATERCRAFT_INPUTS } from "../../executable/cases/internal/WATERCRAFT_INPUTS";
import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeSpacecraft } from "../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import { AutoMovieArchetypeSeatbeltTongue } from "../../models/vehicles/land/AutoMovieArchetypeSeatbeltTongue";
import { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeCableCar } from "../../models/vehicles/rail/AutoMovieArchetypeCableCar";
import { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform } from "../../models/vehicles/rail/AutoMovieArchetypeRailPlatform";
import { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";
import { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { assertArchetypeDetail } from "../test/archetypes/assertArchetypeDetail";
import { separateModelDrawings } from "../test/archetypes/separateModelDrawings";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";
import { BOAT_DRESS } from "./BOAT_DRESS";
import { CABLE_CAR_DRESS } from "./CABLE_CAR_DRESS";
import { DECK_DRESS } from "./DECK_DRESS";
import { RAIL_CARRIAGE_DRESS } from "./RAIL_CARRIAGE_DRESS";
import { RAIL_PLATFORM_DRESS } from "./RAIL_PLATFORM_DRESS";
import { TRANSIT_BUS_DRESS } from "./TRANSIT_BUS_DRESS";

interface IFamily {
  readonly create: (options: AutoMovieArchetypeDetail.IOptions) => IAutoMovieModelDeclaration;

  /** What a viewer finds on it: each one names a drawn part. */
  readonly shows: readonly RegExp[];
  readonly state?: IAutoMovieModelReader.IState;

  /** A hull drawn through its stations leaves the ends of the plain one. */
  readonly hull?: true;
}

const names = (rows: readonly (readonly [RegExp, ...unknown[]])[]): RegExp[] => rows.map(([name]) => name);

const FAMILIES: Readonly<Record<string, IFamily>> = {
  bus: {
    create: (options) => AutoMovieArchetypeTransitBus.create({
      aisleWidth: 0.59, standingFittings: { straps: 2 }, fareReader: true, ...options,
    }),
    shows: names(TRANSIT_BUS_DRESS),
  },
  "rail carriage": {
    create: (options) => AutoMovieArchetypeRailCarriage.create({ seatHeight: 0.44, ...options }, 31),
    shows: names(RAIL_CARRIAGE_DRESS),
  },
  "rail platform": { create: (options) => AutoMovieArchetypeRailPlatform.create(options), shows: names(RAIL_PLATFORM_DRESS) },
  "cable car": {
    create: (options) => AutoMovieArchetypeCableCar.create({ ...AutoMovieArchetypeCableCar.REFERENCE, ...options }),
    shows: names(CABLE_CAR_DRESS),
    state: { hanger: [20] },
  },
  deck: {
    create: (options) => AutoMovieArchetypeDeck.create({ length: 4, beam: 1.4, plate: 0.02, ...options }),
    shows: names(DECK_DRESS),
  },
  car: {
    create: (options) => AutoMovieArchetypeCar.create({
      ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla",
      cockpit: { transmission: "manual", start: "key", parkingBrake: "lever" }, ...options,
    }, 7),
    shows: [
      /^wheel-/, /^hub-/, /^cushion-/, /^backrest-/, /^headlamp-/, /^steering-rim$/, /^gear-knob$/, /^parking-grip$/,
      /^pedal-brake$/, /^door-handle-/,
    ],
  },
  motorcycle: {
    create: (options) => AutoMovieArchetypeMotorcycle.create({ ...MOTORCYCLE_INPUTS.motorcycle, model: "mt07", ...options }, 31),
    shows: [/^body$/, /^handlebar$/, /^seat$/, /^headlamp$/, /^wheel-front$/, /^wheel-rear-rim$/, /^peg-/],
  },
  scooter: {
    create: (options) => AutoMovieArchetypeMotorcycle.create({ ...MOTORCYCLE_INPUTS.scooter, ...options }, 31),
    shows: [/^body$/, /^handlebar$/, /^floorboard$/],
  },
  pram: {
    create: (options) => AutoMovieArchetypePram.create({ ...PRAM_INPUTS, ...options }, 1),
    shows: [/^bassinet$/, /^leftWall$/, /^frontWall$/, /Wheel$/, /-rim$/, /-hub$/, /^bar$/],
  },
  "seat belt's tongue": {
    create: (options) => AutoMovieArchetypeSeatbeltTongue.create({ ...AutoMovieArchetypeSeatbeltTongue.REFERENCE, ...options }),
    shows: [/^plate$/, /^grip$/],
  },
  spacecraft: {
    create: (options) => AutoMovieArchetypeSpacecraft.create({
      length: 8, width: 4, cabinHeight: 2.75, hatchWidth: 1.4, hatchHeight: 2.1, walkwayLength: 3, ...options,
    }, 18),
    shows: [/^cabin-deck$/, /^cabin-roof$/, /^cabin-port$/, /^windscreen$/, /^hatch-leaf$/, /^seat-pan$/, /^console-top$/],
  },
  helicopter: {
    create: (options) => AutoMovieArchetypeHelicopter.create({ ...AIR_INPUTS.helicopter, ...options }, 1),
    shows: [
      /^cabin-roof$/, /^engine-bay$/, /^tailboom$/, /^fin$/, /^mast$/, /^rotor-hub$/, /^rotor-blade-0$/,
      /^tail-blade-0$/, /-skid$/, /-seat$/, /^console$/,
    ],
    hull: true,
  },
  kayak: {
    create: (options) => AutoMovieArchetypeKayak.create(options, 7), shows: names(BOAT_DRESS.kayak), hull: true,
    state: { leftFootSlide: [0.1] },
  },
  "double scull": {
    create: (options) => AutoMovieArchetypeDoubleScull.create(options), shows: names(BOAT_DRESS.doubleScull), hull: true,
    state: { bowRightSweep: [40] },
  },
  dinghy: {
    create: (options) => AutoMovieArchetypeDinghy.create({ ...WATERCRAFT_INPUTS.dinghy, ...options }),
    shows: names(BOAT_DRESS.dinghy), hull: true, state: { boom: [31], sheetSwing: [18] },
  },
  "oared ship": {
    create: (options) => AutoMovieArchetypeScenicShip.create({ ...WATERCRAFT_INPUTS.scenicShip.oared, ...options }),
    shows: [/^hull-topsides$/, /^oar-/, /^blade-port-/, /^blade-starboard-/, /^bench-/], hull: true,
  },
  "square-rigged ship": {
    create: (options) => AutoMovieArchetypeScenicShip.create({ ...WATERCRAFT_INPUTS.scenicShip.squareSail, ...options }),
    shows: [/^hull-topsides$/, /^mast-/, /^yard-/, /^helm-rim$/, /^post-/], hull: true,
  },
  "wheelhouse ship": {
    create: (options) => AutoMovieArchetypeScenicShip.create({ ...WATERCRAFT_INPUTS.scenicShip.wheelhouse, ...options }),
    shows: [/^hull-topsides$/, /^wheelhouse-roof$/, /^wheelhouse-window$/, /^wheelhouse-pillar-/], hull: true,
  },
};

for (const [name, { create, shows, state, hull }] of Object.entries(FAMILIES))
  test(`high detail shows the parts of the ${name} and moves none of them`, (): void => {
    const high = create({ detail: "high" });
    const drawn = separateModelDrawings(high).drawings.map(({ part }) => typeof part === "string" ? part : part.path[0]!);
    const states = state === undefined ? [] : [state];
    if (hull) {
      assert.deepEqual(create({ detail: "low" }), create({}));
      const result = assertArchetypeDetail(create({}), high, states);
      assert.deepEqual(shows.filter((part) => ![...result.drawn].some((id) => part.test(id))), []);
    } else {
      assert.deepEqual(shows.filter((part) => !drawn.some((id) => part.test(id))), []);
      const result = assertDetailSelection(create, drawn[0]!, states);
      assert.deepEqual(shows.filter((part) => ![...result.drawn].some((id) => part.test(id))), []);
    }
  });

test("each main blade has a grip on the rotor head and turns with the rotor", () => {
  const hubs = [2, 3].map((blades) => {
    const params = {
      ...AIR_INPUTS.helicopter,
      build: { mainRotor: { ...AutoMovieArchetypeHelicopter.BUILD.mainRotor, blades } },
    };
    const { detailed, drawn } = assertArchetypeDetail(
      AutoMovieArchetypeHelicopter.create(params, 1),
      AutoMovieArchetypeHelicopter.create({ ...params, detail: "high" }, 1),
      [{ mainRotor: [90] }],
    );
    assert.deepEqual([...drawn].filter((name) => /^rotor-blade-\d+$/.test(name)).sort(),
      Array.from({ length: blades }, (_, i) => `rotor-blade-${i}`));
    const hub = detailed.find(({ name }) => name === "rotor-hub")!;
    assert.ok(hub.geometry.type === "mesh");
    return hub.geometry.mesh.positions.length;
  });
  assert.ok(hubs[1]! > hubs[0]!);
});

test("both bells keep the selected length, mouth and wall in high detail", () => {
  const engine = { ...AutoMovieArchetypeSpacecraft.BUILD.engine, length: 0.62, mouth: 0.34, wall: 0.025 };
  const params = {
    length: 8, width: 4, cabinHeight: 2.75, hatchWidth: 1.4, hatchHeight: 2.1, walkwayLength: 3,
    engines: true, build: { engine },
  };
  const { detailed } = assertArchetypeDetail(
    AutoMovieArchetypeSpacecraft.create(params, 18), AutoMovieArchetypeSpacecraft.create({ ...params, detail: "high" }, 18),
  );
  for (const side of ["port", "starboard"]) {
    const { geometry } = detailed.find(({ name }) => name === `engine-${side}`)!;
    assert.ok(geometry.type === "mesh");
    const points = geometry.mesh.positions;
    const radii: number[] = [];
    for (let i = 0; i < points.length; i += 3)
      if (Math.abs(points[i + 1]! - engine.length) <= 1e-12)
        radii.push(Math.hypot(points[i]!, points[i + 2]!));
    assert.ok(Math.abs(Math.max(...radii) - engine.mouth) <= 1e-12);
    assert.ok(Math.abs(Math.min(...radii) - (engine.mouth - engine.wall)) <= 1e-12);
  }
});

test("the cable grip takes all three proportions from the selected hanger", () => {
  const params = {
    ...AutoMovieArchetypeCableCar.REFERENCE,
    hangerDiameter: 0.1,
    build: { grip: { width: 2, height: 1.6, depth: 3 } },
  };
  const { extent } = assertArchetypeDetail(
    AutoMovieArchetypeCableCar.create(params), AutoMovieArchetypeCableCar.create({ ...params, detail: "high" }), [{ hanger: [20] }],
  );
  const { base } = extent("grip");
  for (const [axis, size] of [0.2, 0.16, 0.3].entries())
    assert.ok(Math.abs(base[axis + 3]! - base[axis]! - size) <= 1e-12, String(axis));
});
