import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEnvironmentRide } from "../../environments/AutoMovieArchetypeEnvironmentRide";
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
const painted = ({ parts }: IAutoMovieModelDeclaration<string, string>): Set<string | undefined> =>
  new Set(parts.filter(({ material, envelope }) => material === undefined && !envelope).map(({ color }) => color));

describe("colors of vehicles", () => {
  // Each with everything that its author may add, so that every color has a part.
  const standingFittings = { straps: 4, colors: all(STANDING_COLORS) };
  const ship = { ...all(AutoMovieArchetypeScenicShip.COLORS), hull: OWN };
  const made: Readonly<Record<string, IAutoMovieModelDeclaration<string, string>>> = {
    aircraft: AutoMovieArchetypeAircraft.create({ ...AIR_INPUTS.aircraft, colors: all(AutoMovieArchetypeAircraft.COLORS) }, 1),
    helicopter: AutoMovieArchetypeHelicopter.create({ ...AIR_INPUTS.helicopter, colors: all(AutoMovieArchetypeHelicopter.COLORS) }, 1),
    spacecraft: AutoMovieArchetypeSpacecraft.create({ engines: true, colors: all(AutoMovieArchetypeSpacecraft.COLORS) }, 1),
    coasterCar: AutoMovieArchetypeEnvironmentRide.coasterCar(undefined, undefined, { restraint: true, colors: all(AutoMovieArchetypeEnvironmentRide.CAR_COLORS) }),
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
    });

  test("what an author leaves out keeps its authored color", () => {
    const { COLORS } = AutoMovieArchetypeTransitBus;
    const bus = painted(AutoMovieArchetypeTransitBus.create({ aisleWidth: 0.59, colors: { driverSeat: OWN } }));
    assert.ok(bus.has(OWN) && bus.has(COLORS.seats) && !bus.has(COLORS.driverSeat));
  });
});
