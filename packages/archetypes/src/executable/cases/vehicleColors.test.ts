import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { separateModelDrawings } from "../../internal/test/archetypes/separateModelDrawings";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { AutoMovieArchetypeDragged } from "../../models/vehicles/land/AutoMovieArchetypeDragged";
import { AutoMovieArchetypeMotorcycle } from "../../models/vehicles/land/AutoMovieArchetypeMotorcycle";
import { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import { AutoMovieArchetypeSeatbeltTongue } from "../../models/vehicles/land/AutoMovieArchetypeSeatbeltTongue";
import { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { AutoMovieArchetypeCableCar } from "../../models/vehicles/rail/AutoMovieArchetypeCableCar";
import { AutoMovieArchetypeBoat } from "../../models/vehicles/water/AutoMovieArchetypeBoat";
import { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";
import { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";
import { BICYCLE_INPUTS } from "./internal/BICYCLE_INPUTS";
import { MOTORCYCLE_INPUTS } from "./internal/MOTORCYCLE_INPUTS";
import { PRAM_INPUTS } from "./internal/PRAM_INPUTS";
import { AutoMovieArchetypeCoasterCar } from "../../models/vehicles/land/AutoMovieArchetypeCoasterCar";
import { STANDING_COLORS } from "../../internal/vehicle-structures/STANDING_COLORS";
import { AutoMovieArchetypeAircraft } from "../../models/vehicles/air/AutoMovieArchetypeAircraft";
import { AutoMovieArchetypeHelicopter } from "../../models/vehicles/air/AutoMovieArchetypeHelicopter";
import { AutoMovieArchetypeSpacecraft } from "../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypeCar } from "../../models/vehicles/land/AutoMovieArchetypeCar";
import { AutoMovieArchetypeTransitBus } from "../../models/vehicles/land/AutoMovieArchetypeTransitBus";
import { AutoMovieArchetypeRailCarriage } from "../../models/vehicles/rail/AutoMovieArchetypeRailCarriage";
import { AutoMovieArchetypeRailPlatform } from "../../models/vehicles/rail/AutoMovieArchetypeRailPlatform";
import { AutoMovieArchetypeDinghy } from "../../models/vehicles/water/AutoMovieArchetypeDinghy";
import { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeKayak } from "../../models/vehicles/water/AutoMovieArchetypeKayak";
import { AutoMovieArchetypeScenicShip } from "../../models/vehicles/water/AutoMovieArchetypeScenicShip";
import { AIR_INPUTS } from "./internal/AIR_INPUTS";
import { CAR_INPUTS } from "./internal/CAR_INPUTS";
import { WATERCRAFT_INPUTS } from "./internal/WATERCRAFT_INPUTS";

const OWN = "#010203";

/** The author's one color for each name that has a color. */
const all = <Name extends string>(colors: Readonly<Record<Name, string>>): Record<Name, string> =>
  Object.fromEntries(Object.keys(colors).map((name) => [name, OWN])) as Record<Name, string>;

/** The colors of the parts. A lamp's lens has a material and an envelope is never drawn. */
const painted = (model: IAutoMovieModelDeclaration<string, string>): Set<string | undefined> =>
  new Set(separateModelDrawings(model).parts.filter(({ material, envelope }) => material === undefined && !envelope).map(({ color }) => color));

describe("colors of vehicles", () => {
  // Each with everything that its author may add, so that every color has a part.
  const standingFittings = { straps: 4, colors: all(STANDING_COLORS) };
  const ship = { ...all(AutoMovieArchetypeScenicShip.COLORS), hull: OWN };
  const made: Readonly<Record<string, IAutoMovieModelDeclaration<string, string>>> = {
    bicycle: AutoMovieArchetypeBicycle.create({ ...BICYCLE_INPUTS, stem: 0.105, colors: all(AutoMovieArchetypeBicycle.COLORS) }),
    motorcycle: AutoMovieArchetypeMotorcycle.create({ ...MOTORCYCLE_INPUTS.motorcycle, model: "mt07", colors: all(AutoMovieArchetypeMotorcycle.COLORS) }, 31),
    scooter: AutoMovieArchetypeMotorcycle.create({ ...MOTORCYCLE_INPUTS.scooter, colors: all(AutoMovieArchetypeMotorcycle.COLORS) }, 31),
    pram: AutoMovieArchetypePram.create({ ...PRAM_INPUTS, colors: all(AutoMovieArchetypePram.COLORS) }, 1),
    tongue: AutoMovieArchetypeSeatbeltTongue.create({ ...AutoMovieArchetypeSeatbeltTongue.REFERENCE, colors: all(AutoMovieArchetypeSeatbeltTongue.COLORS) }),
    wheelchair: AutoMovieArchetypeWheelchair.create({
      kind: "selfPropelled", model: "ergo3-410-7",
      colors: { cloth: OWN, frame: OWN, alloy: OWN, lever: OWN, axle: OWN, rubber: OWN, plastic: OWN },
    }, 1),
    harrow: AutoMovieArchetypeDragged.create({
      kind: "harrow", mass: 95, width: 1.2, length: 1.6, height: 0.18,
      barWidth: 0.05, barHeight: 0.06, tines: { bars: 3, each: 2 }, colors: { metal: OWN, wood: OWN },
    }),
    cableCar: AutoMovieArchetypeCableCar.create({ ...AutoMovieArchetypeCableCar.REFERENCE, colors: all(AutoMovieArchetypeCableCar.COLORS) }),
    boat: AutoMovieArchetypeBoat.create({ kind: "launch", thwarts: 3, colors: all(AutoMovieArchetypeBoat.COLORS) }, 7),
    deck: AutoMovieArchetypeDeck.create({ length: 4, beam: 1.4, plate: 0.02, colors: all(AutoMovieArchetypeDeck.COLORS) }),
    canoePaddle: AutoMovieArchetypeCanoePaddle.create({ colors: all(AutoMovieArchetypeCanoePaddle.COLORS) }, 7),
    kayakPaddle: AutoMovieArchetypeKayakPaddle.create({ length: 2.4, gripSpacing: 0.54, colors: all(AutoMovieArchetypeKayakPaddle.COLORS) }, 1),
    aircraft: AutoMovieArchetypeAircraft.create({ ...AIR_INPUTS.aircraft, colors: all(AutoMovieArchetypeAircraft.COLORS) }, 1),
    helicopter: AutoMovieArchetypeHelicopter.create({ ...AIR_INPUTS.helicopter, colors: all(AutoMovieArchetypeHelicopter.COLORS) }, 1),
    spacecraft: AutoMovieArchetypeSpacecraft.create({ engines: true, colors: all(AutoMovieArchetypeSpacecraft.COLORS) }, 1),
    coasterCar: AutoMovieArchetypeCoasterCar.create(undefined, undefined, { restraint: true, colors: all(AutoMovieArchetypeCoasterCar.CAR_COLORS) }),
    railCarriage: AutoMovieArchetypeRailCarriage.create({ seatHeight: 0.45, standingFittings, colors: all(AutoMovieArchetypeRailCarriage.COLORS) }),
    railPlatform: AutoMovieArchetypeRailPlatform.create({ colors: all(AutoMovieArchetypeRailPlatform.COLORS) }),
    transitBus: AutoMovieArchetypeTransitBus.create({ aisleWidth: 0.59, fareReader: true, standingFittings, colors: all(AutoMovieArchetypeTransitBus.COLORS) }),
    car: AutoMovieArchetypeCar.create({
      ...CAR_INPUTS.sedan, kind: "sedan", model: "corolla", cockpit: { transmission: "manual", start: "key", parkingBrake: "lever" }, colors: all(AutoMovieArchetypeCar.COLORS),
    }, 3),
    dinghy: AutoMovieArchetypeDinghy.create({ ...WATERCRAFT_INPUTS.dinghy, colors: all(AutoMovieArchetypeDinghy.COLORS) }),
    doubleScull: AutoMovieArchetypeDoubleScull.create({ colors: all(AutoMovieArchetypeDoubleScull.COLORS) }),
    kayak: AutoMovieArchetypeKayak.create({ colors: all(AutoMovieArchetypeKayak.COLORS) }),
    oaredShip: AutoMovieArchetypeScenicShip.create({ ...WATERCRAFT_INPUTS.scenicShip.oared, colors: ship }),
    squareSailShip: AutoMovieArchetypeScenicShip.create({ ...WATERCRAFT_INPUTS.scenicShip.squareSail, colors: ship }),
    wheelhouseShip: AutoMovieArchetypeScenicShip.create({ ...WATERCRAFT_INPUTS.scenicShip.wheelhouse, colors: ship }),
  };
  for (const [name, declaration] of Object.entries(made))
    test(`${name} leaves no part in a color that its author replaced`, () => {
      assert.deepEqual([...painted(declaration)], [OWN]);
      const { model } = prepareArchetype(declaration);
      const palette = new Map(model.materials.map((m) => [m.id, m.baseColor.hex]));
      assert.ok(model.parts.some(({ material }) => material && palette.get(material) === OWN), name);
    });

  test("what an author leaves out keeps its authored color", () => {
    const { COLORS } = AutoMovieArchetypeTransitBus;
    const bus = painted(AutoMovieArchetypeTransitBus.create({ aisleWidth: 0.59, colors: { driverSeat: OWN } }));
    assert.ok(bus.has(OWN) && bus.has(COLORS.seats) && !bus.has(COLORS.driverSeat));
  });
});
