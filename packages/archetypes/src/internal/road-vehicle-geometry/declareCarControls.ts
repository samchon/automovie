import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { declareBars } from "../vehicle-structures/declareBars";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_BALL } from "./CAR_RECIPE_BALL";
import { CAR_RECIPE_FOOT } from "./CAR_RECIPE_FOOT";
import { CAR_RECIPE_WHEEL_AFT } from "./CAR_RECIPE_WHEEL_AFT";
import { CAR_RECIPE_WHEEL_HEIGHT } from "./CAR_RECIPE_WHEEL_HEIGHT";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { seatAftCarRecipe } from "./seatAftCarRecipe";
import { shiftCarAnchor } from "./shiftCarAnchor";

/**
 * The steering wheel on its column, the accelerator under the driver's right
 * foot, and the front soles' rests on the cabin floor. The brake, the gear
 * lever, the mirror and the belt grip are not built until a source places them.
 */
export function declareCarControls(l: ICarLayout): ICarGroup {
  const { steeringDiameter, steeringAngle, lockTurns, pedalTravel } = l.d;
  const rim = { part: "steering-rim" };
  const radius: number = sumArchetypeTerms([0.5, steeringDiameter]);
  const spoke: number = sumArchetypeTerms([-1, radius]);
  const lean: number = sumArchetypeTerms([-1, l.pedal]);
  // SAE J1516: the ball of foot lies its tool reference distance ahead of the
  // seating reference point, and the heel point 203 mm back down the pedal
  // plane from it.
  const ball: number = seatAftCarRecipe(l.d.seatHeight);
  const ballFloor = shiftCarAnchor(l.at.seat, { z: ball });
  const heel: IAutoMovieModelAnchor = {
    part: null,
    cast: {
      from: {
        ...ballFloor,
        turn: { x: lean },
        reach: { z: -CAR_RECIPE_BALL },
      },
      toward: { x: 0, y: 1, z: 0 },
      stop: { plane: ballFloor },
    },
  };
  const sole = (x: number) => shiftCarAnchor(heel, { x });
  return {
    parts: [
      {
        id: "steering-rim",
        shape: { type: "cylinder", radius, height: 0.03 },
        ...CAR_LOOKS.dark,
      },
      ...declareBars([
        {
          id: "steering-column",
          radius: 0.02,
          from: { ...rim, offset: { y: -0.3 } },
          to: rim,
          ...CAR_LOOKS.grey,
        },
        {
          id: "steering-spoke",
          radius: 0.008,
          from: { ...rim, offset: { x: spoke, y: 0.02 } },
          to: { ...rim, offset: { x: radius, y: 0.02 } },
          ...CAR_LOOKS.metal,
        },
      ]),
      {
        id: "pedal-accelerator",
        shape: { type: "box", width: 0.05, height: 0.01, depth: 0.08 },
        ...CAR_LOOKS.dark,
      },
    ],
    connections: [
      {
        // The wheel's plane leans from upright, its face toward the driver.
        parent: {
          ...shiftCarAnchor(l.at.seat, {
            x: l.driver,
            y: CAR_RECIPE_WHEEL_HEIGHT,
            z: sumArchetypeTerms([1, ball], [-CAR_RECIPE_WHEEL_AFT]),
          }),
          turn: { x: sumArchetypeTerms([1, steeringAngle], [-90]) },
        },
        child: rim,
      },
      {
        // Up the pedal plane from the heel point to the ball of foot.
        parent: {
          ...sole(sumArchetypeTerms([1, l.driver], [-CAR_RECIPE_FOOT])),
          turn: { x: lean },
          reach: { z: CAR_RECIPE_BALL },
        },
        child: { part: "pedal-accelerator" },
      },
    ],
    joints: [
      {
        id: "wheel",
        kind: "wheel",
        at: rim,
        carries: ["steering-rim", "steering-spoke"],
        rides: null,
        grip: "power",
        aperture: 0.03,
        radius,
        travel: sumArchetypeTerms([180, lockTurns]),
      },
      {
        id: "accelerator",
        kind: "pedal",
        at: { part: "pedal-accelerator", align: { y: "max" } },
        carries: ["pedal-accelerator"],
        rides: null,
        width: 0.05,
        depth: 0.08,
        travel: pedalTravel,
      },
    ],
    sites: [
      {
        id: "rightSteeringGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          ...rim,
          offset: { x: spoke },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: 0.03,
      },
      ...(
        [
          [
            "driverLeftRest",
            sumArchetypeTerms([1, l.driver], [CAR_RECIPE_FOOT]),
          ],
          [
            "passengerLeftRest",
            sumArchetypeTerms([CAR_RECIPE_FOOT], [-1, l.driver]),
          ],
          [
            "passengerRightRest",
            sumArchetypeTerms([-1, l.driver], [-CAR_RECIPE_FOOT]),
          ],
        ] as const
      ).map(
        ([id, x]) =>
          ({
            id,
            kind: "surface",
            at: sole(x),
          }) as const,
      ),
    ],
  };
}
