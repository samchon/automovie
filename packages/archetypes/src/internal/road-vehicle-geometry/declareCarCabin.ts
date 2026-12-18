import type { IAutoMovieModelAnchor } from "@automovie/interface";

import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_BACK_DEPTH } from "./CAR_RECIPE_BACK_DEPTH";
import { CAR_RECIPE_BACK_HEIGHT } from "./CAR_RECIPE_BACK_HEIGHT";
import { CAR_RECIPE_BACK_OFFSET } from "./CAR_RECIPE_BACK_OFFSET";
import { CAR_RECIPE_BALL } from "./CAR_RECIPE_BALL";
import { CAR_RECIPE_FOOT } from "./CAR_RECIPE_FOOT";
import { CAR_RECIPE_ROW_PITCH } from "./CAR_RECIPE_ROW_PITCH";
import { CAR_RECIPE_WHEEL_AFT } from "./CAR_RECIPE_WHEEL_AFT";
import { CAR_RECIPE_WHEEL_HEIGHT } from "./CAR_RECIPE_WHEEL_HEIGHT";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { seatAftCarRecipe } from "./seatAftCarRecipe";
import { shiftCarAnchor } from "./shiftCarAnchor";

const UP = { x: 0, y: 1, z: 0 };

/** A seat cushion's depth, metres. */
const DEPTH: number = 0.48;

/**
 * The front pair of seats and, except in a van, the rear bench, each with its
 * reclining back.
 */
export function declareCarSeats(l: ICarLayout): ICarGroup {
  const row = shiftCarAnchor;
  const seats = [
    {
      id: "driverSeat",
      name: "driver",
      x: l.driver,
      at: l.at.seat,
      width: 0.5,
      holds: {
        footrests: { left: "driverLeftRest", right: "accelerator" },
        handholds: { right: "rightSteeringGrip" },
      },
    },
    {
      id: "passengerSeat",
      name: "passenger",
      x: sumArchetypeTerms([-1, l.driver]),
      at: l.at.seat,
      width: 0.5,
      holds: {
        footrests: { left: "passengerLeftRest", right: "passengerRightRest" },
      },
    },
    {
      id: "rearSeat",
      name: "rear",
      x: 0,
      at: row(l.at.seat, { z: -CAR_RECIPE_ROW_PITCH }),
      width: sumArchetypeTerms([1, l.d.width], [-0.3]),
      holds: {},
    },
  ] as const;
  const rows = seats.slice(0, l.kind === "van" ? 2 : 3);
  const cushionTop: number = sumArchetypeTerms([1, l.cushion], [-1, l.floor]);
  return {
    ...declareBoxes(
      rows.flatMap(({ name, x, at, width }) => [
        {
          id: `cushion-${name}`,
          size: [width, 0.12, DEPTH] as const,
          // The seating reference lies a back's offset ahead of the cushion's
          // rear edge.
          on: row(at, {
            x,
            y: cushionTop,
            z: -CAR_RECIPE_BACK_OFFSET,
          }),
          by: { y: "max", z: "min" } as const,
          ...CAR_LOOKS.cloth,
        },
        {
          id: `backrest-${name}`,
          size: [width, CAR_RECIPE_BACK_HEIGHT, CAR_RECIPE_BACK_DEPTH] as const,
          on: {
            part: `cushion-${name}`,
            align: { y: "max", z: "min" },
          } as const,
          by: { y: "min", z: "max" } as const,
          ...CAR_LOOKS.cloth,
        },
      ]),
    ),
    // A back whose recline is 0 does not recline, so it has no hinge.
    joints:
      l.d.recline > 0
        ? rows.map(({ id, name }) => ({
            id: `${id}Back` as const,
            kind: "hinge",
            at: {
              part: `backrest-${name}`,
              align: { y: "min", z: "max" },
              facing: { out: { x: -1, y: 0, z: 0 }, along: UP },
            },
            carries: [`backrest-${name}`],
            rides: null,
            travel: l.d.recline,
          }))
        : [],
    sites: rows.map(({ id, name, width, holds }) => ({
      id,
      kind: "seat",
      at: { part: `cushion-${name}`, align: { y: "max", z: "max" } },
      depth: DEPTH,
      width,
      back: CAR_RECIPE_BACK_HEIGHT,
      ...holds,
    })),
  };
}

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
          facing: { out: UP, along: { x: 0, y: 0, z: 1 } },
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
