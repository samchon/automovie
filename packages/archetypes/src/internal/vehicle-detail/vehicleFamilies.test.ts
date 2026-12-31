import type {
  IAutoMovieModelReader,
  IAutoMoviePart,
  IAutoMoviePartUse,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AIR_INPUTS } from "../../executable/cases/internal/AIR_INPUTS";
import { CAR_INPUTS } from "../../executable/cases/internal/CAR_INPUTS";
import { MOTORCYCLE_INPUTS } from "../../executable/cases/internal/MOTORCYCLE_INPUTS";
import { PRAM_INPUTS } from "../../executable/cases/internal/PRAM_INPUTS";
import { WATERCRAFT_INPUTS } from "../../executable/cases/internal/WATERCRAFT_INPUTS";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHelicopter } from "../../templates/vehicles/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeSpacecraft } from "../../templates/vehicles/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeCar } from "../../templates/vehicles/AutoMovieArchetypeCar";
import { AutoMovieArchetypeMotorcycle } from "../../templates/vehicles/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypePram } from "../../templates/vehicles/AutoMovieArchetypePram";
import { AutoMovieArchetypeSeatbeltTongue } from "../../templates/vehicles/AutoMovieArchetypeSeatbeltTongue";
import { AutoMovieArchetypeTransitBus } from "../../templates/vehicles/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeCableCar } from "../../templates/vehicles/AutoMovieArchetypeCableCar";
import { AutoMovieArchetypeRailCarriage } from "../../templates/vehicles/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform } from "../../templates/vehicles/AutoMovieArchetypeRailPlatform";
import { AutoMovieArchetypeDeck } from "../../templates/vehicles/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeDinghy } from "../../templates/vehicles/AutoMovieArchetypeDinghy";
import { AutoMovieArchetypeDoubleScull } from "../../templates/vehicles/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeKayak } from "../../templates/vehicles/AutoMovieArchetypeKayak";
import { AutoMovieArchetypeScenicShip } from "../../templates/vehicles/AutoMovieArchetypeScenicShip";
import { assertDetailSelection } from "../test/archetypes/assertDetailSelection";
import { readPartDetailPair } from "../test/archetypes/readPartDetailPair";
import { BOAT_DRESS } from "./BOAT_DRESS";
import { CABLE_CAR_DRESS } from "./CABLE_CAR_DRESS";
import { DECK_DRESS } from "./DECK_DRESS";
import { RAIL_CARRIAGE_DRESS } from "./RAIL_CARRIAGE_DRESS";
import { RAIL_PLATFORM_DRESS } from "./RAIL_PLATFORM_DRESS";
import { TRANSIT_BUS_DRESS } from "./TRANSIT_BUS_DRESS";

interface IFamily {
  readonly make: () => IAutoMoviePart;
  readonly seed?: number;

  /** What a viewer finds on it: each one names a drawn part. */
  readonly shows: readonly RegExp[];
  readonly state?: IAutoMovieModelReader.IState;

  /** A hull drawn through its stations leaves the ends of the plain one. */
  readonly hull?: true;
}

const names = (rows: readonly (readonly [RegExp, ...unknown[]])[]): RegExp[] => rows.map(([name]) => name);

const withDetail = (part: IAutoMoviePart, seed: number | undefined, detail?: "low" | "high"): IAutoMoviePartUse =>
  AutoMovieArchetypePart.use(part, {
    ...(seed === undefined ? {} : { seed }),
    ...(detail === undefined ? {} : { detail }),
  });

const FAMILIES: Readonly<Record<string, IFamily>> = {
  bus: {
    make: () => AutoMovieArchetypeTransitBus.part({
      aisleWidth: 0.59, standingFittings: { straps: 2 }, fareReader: true,
    }),
    shows: names(TRANSIT_BUS_DRESS),
  },
  "rail carriage": {
    make: () => AutoMovieArchetypeRailCarriage.part({ seatHeight: 0.44 }),
    seed: 31,
    shows: names(RAIL_CARRIAGE_DRESS),
  },
  "rail platform": { make: () => AutoMovieArchetypeRailPlatform.part({}), shows: names(RAIL_PLATFORM_DRESS) },
  "cable car": {
    make: () => AutoMovieArchetypeCableCar.part({ ...AutoMovieArchetypeCableCar.REFERENCE }),
    shows: names(CABLE_CAR_DRESS),
    state: { hanger: [20] },
  },
  deck: {
    make: () => AutoMovieArchetypeDeck.part({ length: 4, beam: 1.4, plate: 0.02 }),
    shows: names(DECK_DRESS),
  },
  car: {
    make: () => AutoMovieArchetypeCar.part({
      ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla",
      cockpit: { transmission: "manual", start: "key", parkingBrake: "lever" },
    }),
    seed: 7,
    shows: [
      /^wheel-/, /^hub-/, /^cushion-/, /^backrest-/, /^headlamp-/, /^steering-rim$/, /^gear-knob$/, /^parking-grip$/,
      /^pedal-brake$/, /^door-handle-/,
    ],
  },
  motorcycle: {
    make: () => AutoMovieArchetypeMotorcycle.part({ ...MOTORCYCLE_INPUTS.motorcycle, model: "mt07" }),
    seed: 31,
    shows: [/^body$/, /^handlebar$/, /^seat$/, /^headlamp$/, /^wheel-front$/, /^wheel-rear-rim$/, /^peg-/],
  },
  scooter: {
    make: () => AutoMovieArchetypeMotorcycle.part({ ...MOTORCYCLE_INPUTS.scooter }),
    seed: 31,
    shows: [/^body$/, /^handlebar$/, /^floorboard$/],
  },
  pram: {
    make: () => AutoMovieArchetypePram.part({ ...PRAM_INPUTS }),
    seed: 1,
    shows: [/bassinet$/, /wallLeft$/, /wallFront$/, /tyre$/, /-rim$/, /-hub$/, /pushBar$/],
  },
  "seat belt's tongue": {
    make: () => AutoMovieArchetypeSeatbeltTongue.part({ ...AutoMovieArchetypeSeatbeltTongue.REFERENCE }),
    shows: [/^plate$/, /^grip$/],
  },
  spacecraft: {
    make: () => AutoMovieArchetypeSpacecraft.part({
      length: 8, width: 4, cabinHeight: 2.75, hatchWidth: 1.4, hatchHeight: 2.1, walkwayLength: 3,
    }),
    seed: 18,
    shows: [/deck$/, /roof$/, /portWall$/, /windscreen$/, /boardingHatch-leaf$/, /seatPan$/, /consoleTop$/],
  },
  helicopter: {
    make: () => AutoMovieArchetypeHelicopter.part({ ...AIR_INPUTS.helicopter }),
    seed: 1,
    shows: [
      /cabin-roof$/, /engine-bay$/, /tailboom$/, /fin$/, /mast$/, /rotor-hub$/, /rotor-blade-0$/,
      /tail-blade-0$/, /-skid$/, /-seat$/, /console$/,
    ],
    hull: true,
  },
  kayak: {
    make: () => AutoMovieArchetypeKayak.part({}),
    seed: 7,
    shows: names(BOAT_DRESS.kayak),
    hull: true,
    state: { leftFootSlide: [0.1] },
  },
  "double scull": {
    make: () => AutoMovieArchetypeDoubleScull.part({}),
    shows: names(BOAT_DRESS.doubleScull),
    hull: true,
    state: { bowRightSweep: [40] },
  },
  dinghy: {
    make: () => AutoMovieArchetypeDinghy.part({ ...WATERCRAFT_INPUTS.dinghy }),
    shows: names(BOAT_DRESS.dinghy),
    hull: true,
    state: { boom: [31], sheetSwing: [18] },
  },
  "oared ship": {
    make: () => AutoMovieArchetypeScenicShip.part({ ...WATERCRAFT_INPUTS.scenicShip.oared }),
    shows: [/^hull-topsides$/, /^oar-/, /^blade-port-/, /^blade-starboard-/, /^bench-/],
    hull: true,
  },
  "square-rigged ship": {
    make: () => AutoMovieArchetypeScenicShip.part({ ...WATERCRAFT_INPUTS.scenicShip.squareSail }),
    shows: [/^hull-topsides$/, /^mast-/, /^yard-/, /^helm-rim$/, /^post-/],
    hull: true,
  },
  "wheelhouse ship": {
    make: () => AutoMovieArchetypeScenicShip.part({ ...WATERCRAFT_INPUTS.scenicShip.wheelhouse }),
    shows: [/^hull-topsides$/, /^wheelhouse-roof$/, /^wheelhouse-window$/, /^wheelhouse-pillar-/],
    hull: true,
  },
};

for (const [name, { make, seed, shows, state, hull }] of Object.entries(FAMILIES))
  test(`high detail shows the parts of the ${name} and moves none of them`, (): void => {
    const part = make();
    const states = state === undefined ? [] : [state];
    const pair = readPartDetailPair(
      withDetail(part, seed),
      withDetail(part, seed, "low"),
      withDetail(part, seed, "high"),
      states,
    );
    try {
      if (hull) {
        assert.deepEqual(shows.filter((pattern) => ![...pair.drawn].some((id) => pattern.test(id))), []);
      } else {
        const target = pair.names[0]!;
        const result = assertDetailSelection((options) => withDetail(part, seed, options.detail), target, states);
        assert.deepEqual(shows.filter((pattern) => ![...result.drawn].some((id) => pattern.test(id))), []);
      }
    } finally {
      pair.fixture.close();
    }
  });

test("each main blade has a grip on the rotor head and turns with the rotor", () => {
  const hubs = [2, 3].map((blades) => {
    const part = AutoMovieArchetypeHelicopter.part({
      ...AIR_INPUTS.helicopter,
      build: { mainRotor: { ...AutoMovieArchetypeHelicopter.BUILD.mainRotor, blades } },
    });
    const pair = readPartDetailPair(
      withDetail(part, 1),
      withDetail(part, 1, "low"),
      withDetail(part, 1, "high"),
      [{ mainRotor: [90] }],
    );
    try {
      assert.deepEqual([...pair.drawn].filter((name) => /^rotor-blade-\d+$/.test(name)).sort(),
        Array.from({ length: blades }, (_, i) => `rotor-blade-${i}`));
      const hub = pair.detailed.find(({ name }) => name === "rotor-hub")!;
      assert.ok(hub.geometry.type === "mesh");
      return hub.geometry.mesh.positions.length;
    } finally {
      pair.fixture.close();
    }
  });
  assert.ok(hubs[1]! > hubs[0]!);
});

test("both bells keep the selected length, mouth and wall in high detail", () => {
  const engine = { ...AutoMovieArchetypeSpacecraft.BUILD.engine, length: 0.62, mouth: 0.34, wall: 0.025 };
  const part = AutoMovieArchetypeSpacecraft.part({
    length: 8, width: 4, cabinHeight: 2.75, hatchWidth: 1.4, hatchHeight: 2.1, walkwayLength: 3,
    engines: true, build: { engine },
  });
  const pair = readPartDetailPair(
    withDetail(part, 18),
    withDetail(part, 18, "low"),
    withDetail(part, 18, "high"),
  );
  try {
    for (const side of ["port", "starboard"]) {
      const { geometry } = pair.detailed.find(({ name }) => name !== null && name.endsWith(`${side}Engine`))!;
      assert.ok(geometry.type === "mesh");
      const points = geometry.mesh.positions;
      const radii: number[] = [];
      for (let i = 0; i < points.length; i += 3)
        if (Math.abs(points[i + 1]! - engine.length) <= 1e-12)
          radii.push(Math.hypot(points[i]!, points[i + 2]!));
      assert.ok(Math.abs(Math.max(...radii) - engine.mouth) <= 1e-12);
      assert.ok(Math.abs(Math.min(...radii) - (engine.mouth - engine.wall)) <= 1e-12);
    }
  } finally {
    pair.fixture.close();
  }
});

test("the cable grip takes all three proportions from the selected hanger", () => {
  const part = AutoMovieArchetypeCableCar.part({
    ...AutoMovieArchetypeCableCar.REFERENCE,
    hangerDiameter: 0.1,
    build: { grip: { width: 2, height: 1.6, depth: 3 } },
  });
  const pair = readPartDetailPair(
    withDetail(part, undefined),
    withDetail(part, undefined, "low"),
    withDetail(part, undefined, "high"),
    [{ hanger: [20] }],
  );
  try {
    const { base } = pair.extent("grip");
    for (const [axis, size] of [0.2, 0.16, 0.3].entries())
      assert.ok(Math.abs(base[axis + 3]! - base[axis]! - size) <= 1e-12, String(axis));
  } finally {
    pair.fixture.close();
  }
});
