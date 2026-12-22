import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import type { CarDimension } from "./CarDimension";

import { declareBars } from "../vehicle-structures/declareBars";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_RECIPE_BALL } from "./CAR_RECIPE_BALL";
import { CAR_RECIPE_FOOT } from "./CAR_RECIPE_FOOT";
import { CAR_RECIPE_WHEEL_AFT } from "./CAR_RECIPE_WHEEL_AFT";
import { CAR_RECIPE_WHEEL_HEIGHT } from "./CAR_RECIPE_WHEEL_HEIGHT";
import type { ICarCockpit } from "./ICarCockpit";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/**
 * The steering wheel on its column, the accelerator under the driver's right
 * foot, and the front soles' rests on the cabin floor. A cockpit adds the
 * brake and clutch pedals, the horn pad, the ignition and the turn-signal
 * stalk.
 */
export function declareCarControls(
  l: ICarLayout,
  cockpit?: ICarCockpit,
): ICarGroup {
  const { steeringDiameter, steeringAngle, lockTurns, pedalTravel } = l.d;
  const rim = { part: "steering-rim" };
  const radius: Bind<number> = { operator: "*", left: 0.5, right: steeringDiameter };
  const spoke: Bind<number> = { operator: "*", left: -1, right: radius } as const;
  const lean: Bind<number> = { operator: "*", left: -1, right: l.pedal } as const;
  const ball = l.d.seatAft;
  const ballFloor = shiftCarAnchor(l.at.seat, { z: ball });
  const heel: Bind<IAutoMovieModelAnchor> = {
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
  const sole = (x: Bind<number>) => shiftCarAnchor(heel, { x });
  // The brake sits under the occupant's centreline, the clutch across from
  // the accelerator.
  const pedals =
    cockpit === undefined
      ? []
      : [
          { id: "brakePedal" as const, part: "pedal-brake", offset: 0 },
          ...(cockpit.transmission === "manual"
            ? [
                {
                  id: "clutchPedal" as const,
                  part: "pedal-clutch",
                  offset: CAR_RECIPE_FOOT,
                },
              ]
            : []),
        ];
  return {
    parts: [
      {
        id: "steering-rim",
        shape: {
          type: "tube",
          segments: 32,
          stations: [-0.015, 0.015].map((y) => ({
            y, outer: radius, inner: { operator: "-" as const, left: radius, right: 0.03 },
          })),
        },
        ...CAR_LOOKS.dark,
      },
      ...declareBars<CarDimension>([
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
          from: { ...rim, offset: { x: spoke } },
          to: { ...rim, offset: { x: radius } },
          ...CAR_LOOKS.metal,
        },
        ...(cockpit === undefined
          ? []
          : [
              {
                id: "turn-stalk",
                radius: 0.007,
                from: { ...rim, offset: { y: -0.06 } },
                to: { ...rim, offset: { x: 0.14, y: -0.06 } },
                ...CAR_LOOKS.dark,
              },
              {
                id: "horn-pad",
                radius: 0.06,
                from: { ...rim, offset: { y: 0.008 } },
                to: { ...rim, offset: { y: 0.028 } },
                ...CAR_LOOKS.dark,
              },
              {
                id: "ignition-cylinder",
                radius: 0.018,
                from: { ...rim, offset: { x: -0.05, y: -0.12 } },
                to: { ...rim, offset: { x: -0.05, y: -0.08 } },
                ...CAR_LOOKS.metal,
              },
            ]),
      ]),
      {
        id: "pedal-accelerator",
        shape: { type: "box", width: 0.05, height: 0.01, depth: 0.08 },
        ...CAR_LOOKS.dark,
      },
      ...pedals.map(({ part }) => ({
        id: part,
        shape: {
          type: "box" as const,
          width: 0.07,
          height: 0.01,
          depth: 0.06,
        },
        ...CAR_LOOKS.dark,
      })),
    ],
    connections: [
      {
        // The wheel's plane leans from upright, its face toward the driver.
        parent: {
          ...shiftCarAnchor(l.at.seat, {
            x: l.driver,
            y: CAR_RECIPE_WHEEL_HEIGHT,
            z: { operator: "-", left: ball, right: CAR_RECIPE_WHEEL_AFT },
          }),
          turn: { x: { operator: "-", left: steeringAngle, right: 90 } },
        },
        child: rim,
      },
      {
        // Up the pedal plane from the heel point to the ball of foot.
        parent: {
          ...sole({ operator: "-", left: l.driver, right: CAR_RECIPE_FOOT }),
          turn: { x: lean },
          reach: { z: CAR_RECIPE_BALL },
        },
        child: { part: "pedal-accelerator" },
      },
      ...pedals.map(({ part, offset }) => ({
        parent: {
          ...sole({ operator: "+", left: l.driver, right: offset }),
          turn: { x: lean },
          reach: { z: CAR_RECIPE_BALL },
        },
        child: { part },
      })),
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
        travel: { operator: "*", left: 180, right: lockTurns },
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
      ...pedals.map(
        ({ id, part }) =>
          ({
            id,
            kind: "pedal",
            at: { part, align: { y: "max" } },
            carries: [part],
            rides: null,
            width: 0.07,
            depth: 0.06,
            travel: pedalTravel,
          }) as const,
      ),
      ...(cockpit === undefined
        ? []
        : ([
            {
              id: "hornPad",
              kind: "button",
              at: { part: "horn-pad", align: { y: "max" } },
              carries: ["horn-pad"],
              rides: "wheel",
              travel: 0.005,
            },
            {
              id: "turnSignalStalk",
              kind: "hinge",
              at: { ...rim, offset: { y: -0.06 } },
              travel: 10,
              reverse: 10,
              carries: ["turn-stalk"],
              rides: null,
            },
            {
              id: "ignition",
              kind: "knob",
              at: { part: "ignition-cylinder", align: { y: "max" } },
              travel: 90,
              carries: ["ignition-cylinder"],
              rides: null,
              aperture: 0.036,
            },
          ] as const)),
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
      {
        id: "leftSteeringGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          ...rim,
          offset: { x: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: 0.03,
      },
      ...(
        [
          [
            "driverLeftRest",
            { operator: "+", left: l.driver, right: CAR_RECIPE_FOOT },
          ],
          [
            "passengerLeftRest",
            { operator: "-", left: CAR_RECIPE_FOOT, right: l.driver },
          ],
          [
            "passengerRightRest",
            { operator: "-", left: { operator: "*", left: -1, right: l.driver }, right: CAR_RECIPE_FOOT },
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
