import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelPublication, IAutoMoviePart } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { STANDING_COLORS } from "../../internal/vehicle-structures/STANDING_COLORS";
import { AutoMovieArchetypeAircraft } from "../../templates/vehicles/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeBicycle } from "../../templates/vehicles/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeBoat } from "../../templates/vehicles/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCableCar } from "../../templates/vehicles/AutoMovieArchetypeCableCar";
import { AutoMovieArchetypeCanoePaddle } from "../../templates/vehicles/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeCar } from "../../templates/vehicles/AutoMovieArchetypeCar";
import { AutoMovieArchetypeCoasterCar } from "../../templates/vehicles/AutoMovieArchetypeCoasterCar";
import { AutoMovieArchetypeDeck } from "../../templates/vehicles/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeDinghy } from "../../templates/vehicles/AutoMovieArchetypeDinghy";
import { AutoMovieArchetypeDoubleScull } from "../../templates/vehicles/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeDragged } from "../../templates/vehicles/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeHelicopter } from "../../templates/vehicles/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeKayak } from "../../templates/vehicles/AutoMovieArchetypeKayak";
import { AutoMovieArchetypeKayakPaddle } from "../../templates/vehicles/AutoMovieArchetypeKayakPaddle";
import { AutoMovieArchetypeMotorcycle } from "../../templates/vehicles/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypePram } from "../../templates/vehicles/AutoMovieArchetypePram";
import { AutoMovieArchetypeRailCarriage } from "../../templates/vehicles/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform } from "../../templates/vehicles/AutoMovieArchetypeRailPlatform";
import { AutoMovieArchetypeScenicShip } from "../../templates/vehicles/AutoMovieArchetypeScenicShip";
import { AutoMovieArchetypeSeatbeltTongue } from "../../templates/vehicles/AutoMovieArchetypeSeatbeltTongue";
import { AutoMovieArchetypeSpacecraft } from "../../templates/vehicles/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeTransitBus } from "../../templates/vehicles/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeWheelchair } from "../../templates/vehicles/AutoMovieArchetypeWheelchair";
import { AIR_INPUTS } from "./internal/AIR_INPUTS";
import { asPartCase } from "./internal/asPartCase";
import { BICYCLE_INPUTS } from "./internal/BICYCLE_INPUTS";
import { CAR_INPUTS } from "./internal/CAR_INPUTS";
import { MOTORCYCLE_INPUTS } from "./internal/MOTORCYCLE_INPUTS";
import { PRAM_INPUTS } from "./internal/PRAM_INPUTS";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";

const OWN = "#010203";

/** The author's one color for each name that has a color. */
const all = <Name extends string>(colors: Readonly<Record<Name, string>>): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<Name, string>;

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

const compilePart = (name: string, part: IAutoMoviePart, seed?: number): IAutoMovieModelPublication.IRest =>
  requireArchetypeFixture(
    compiler.model.compile(asPartCase(name, part, seed === undefined ? undefined : { seed })),
  ).model;

/** The opaque sRGB swatches of the compiled parts. Translucent glazing keeps its own material. */
const painted = (model: IAutoMovieModelPublication.IRest): Set<string | undefined> => {
  const palette = new Map(model.materials.map((m) => [m.id, m]));
  return new Set(
    model.parts
      .map(({ material }) => (material === undefined || material === null ? undefined : palette.get(material)))
      .filter((mat) => mat === undefined || (mat.opacity === undefined || mat.opacity >= 1))
      .map((mat) => mat?.baseColor.hex?.toLowerCase()),
  );
};

describe("colors of vehicles", () => {
  // Each with everything that its author may add, so that every color has a part.
  const standingFittings = { straps: 4, colors: all(STANDING_COLORS) };
  const ship = { ...all(AutoMovieArchetypeScenicShip.COLORS), hull: OWN };
  const made: Readonly<Record<string, readonly [IAutoMoviePart, number?]>> = {
    bicycle: [AutoMovieArchetypeBicycle.part({ ...BICYCLE_INPUTS, stem: 0.105, colors: all(AutoMovieArchetypeBicycle.COLORS) })],
    motorcycle: [AutoMovieArchetypeMotorcycle.part({ ...MOTORCYCLE_INPUTS.motorcycle, model: "mt07", colors: all(AutoMovieArchetypeMotorcycle.COLORS) }), 31],
    scooter: [AutoMovieArchetypeMotorcycle.part({ ...MOTORCYCLE_INPUTS.scooter, colors: all(AutoMovieArchetypeMotorcycle.COLORS) }), 31],
    pram: [AutoMovieArchetypePram.part({ ...PRAM_INPUTS, colors: all(AutoMovieArchetypePram.COLORS) }), 1],
    tongue: [AutoMovieArchetypeSeatbeltTongue.part({ ...AutoMovieArchetypeSeatbeltTongue.REFERENCE, colors: all(AutoMovieArchetypeSeatbeltTongue.COLORS) })],
    wheelchair: [AutoMovieArchetypeWheelchair.part({
      kind: "selfPropelled", model: "ergo3-410-7",
      colors: { cloth: OWN, frame: OWN, alloy: OWN, lever: OWN, axle: OWN, rubber: OWN, plastic: OWN },
    }), 1],
    harrow: [AutoMovieArchetypeDragged.part({
      kind: "harrow", mass: 95, width: 1.2, length: 1.6, height: 0.18,
      barWidth: 0.05, barHeight: 0.06, tines: { bars: 3, each: 2 }, colors: { metal: OWN, wood: OWN },
    })],
    cableCar: [AutoMovieArchetypeCableCar.part({ ...AutoMovieArchetypeCableCar.REFERENCE, colors: all(AutoMovieArchetypeCableCar.COLORS) })],
    boat: [AutoMovieArchetypeBoat.part({ kind: "launch", thwarts: 3, colors: all(AutoMovieArchetypeBoat.COLORS) }), 7],
    deck: [AutoMovieArchetypeDeck.part({ length: 4, beam: 1.4, plate: 0.02, colors: all(AutoMovieArchetypeDeck.COLORS) })],
    canoePaddle: [AutoMovieArchetypeCanoePaddle.part({ colors: all(AutoMovieArchetypeCanoePaddle.COLORS) }), 7],
    kayakPaddle: [AutoMovieArchetypeKayakPaddle.part({ length: 2.4, gripSpacing: 0.54, colors: all(AutoMovieArchetypeKayakPaddle.COLORS) }), 1],
    aircraft: [AutoMovieArchetypeAircraft.part({ ...AIR_INPUTS.aircraft, colors: all(AutoMovieArchetypeAircraft.COLORS) }), 1],
    helicopter: [AutoMovieArchetypeHelicopter.part({ ...AIR_INPUTS.helicopter, colors: all(AutoMovieArchetypeHelicopter.COLORS) }), 1],
    spacecraft: [AutoMovieArchetypeSpacecraft.part({ engines: true, colors: all(AutoMovieArchetypeSpacecraft.COLORS) }), 1],
    coasterCar: [AutoMovieArchetypeCoasterCar.part({ restraint: true, colors: all(AutoMovieArchetypeCoasterCar.COLORS) })],
    railCarriage: [AutoMovieArchetypeRailCarriage.part({ seatHeight: 0.45, standingFittings, colors: all(AutoMovieArchetypeRailCarriage.COLORS) })],
    railPlatform: [AutoMovieArchetypeRailPlatform.part({ colors: all(AutoMovieArchetypeRailPlatform.COLORS) })],
    transitBus: [AutoMovieArchetypeTransitBus.part({ aisleWidth: 0.59, fareReader: true, standingFittings, colors: all(AutoMovieArchetypeTransitBus.COLORS) })],
    car: [AutoMovieArchetypeCar.part({
      ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla", cockpit: { transmission: "manual", start: "key", parkingBrake: "lever" }, colors: all(AutoMovieArchetypeCar.COLORS),
    }), 3],
    dinghy: [AutoMovieArchetypeDinghy.part({ ...WATERCRAFT_INPUTS.dinghy, colors: all(AutoMovieArchetypeDinghy.COLORS) })],
    doubleScull: [AutoMovieArchetypeDoubleScull.part({ colors: all(AutoMovieArchetypeDoubleScull.COLORS) })],
    kayak: [AutoMovieArchetypeKayak.part({ colors: all(AutoMovieArchetypeKayak.COLORS) })],
    oaredShip: [AutoMovieArchetypeScenicShip.part({ ...WATERCRAFT_INPUTS.scenicShip.oared, colors: ship })],
    squareSailShip: [AutoMovieArchetypeScenicShip.part({ ...WATERCRAFT_INPUTS.scenicShip.squareSail, colors: ship })],
    wheelhouseShip: [AutoMovieArchetypeScenicShip.part({ ...WATERCRAFT_INPUTS.scenicShip.wheelhouse, colors: ship })],
  };
  for (const [name, [part, seed]] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      const model = compilePart(name, part, seed);
      assert.deepEqual([...painted(model)], [OWN]);
      assert.ok(model.parts.length > 0, name);
    });

  test("what an author leaves out keeps its authored color", () => {
    const { COLORS } = AutoMovieArchetypeTransitBus;
    const bus = painted(compilePart(
      "transitBus",
      AutoMovieArchetypeTransitBus.part({ aisleWidth: 0.59, colors: { driverSeat: OWN } }),
    ));
    assert.ok(bus.has(OWN) && bus.has(COLORS.seats.toLowerCase()) && !bus.has(COLORS.driverSeat.toLowerCase()));
  });
});
