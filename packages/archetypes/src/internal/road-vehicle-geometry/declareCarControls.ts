import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { declareBars } from "../vehicle-structures/declareBars";
import type { CarDimension } from "./CarDimension";
import type { ICarCockpit } from "./ICarCockpit";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { declareCarPedalStems } from "./declareCarPedalStems";
import { declareCarSteeringFittings } from "./declareCarSteeringFittings";
import { shiftCarAnchor } from "./shiftCarAnchor";

/**
 * The steering wheel on its column, the accelerator under the driver's right
 * foot, and the front soles' rests on the cabin floor. A cockpit adds the
 * brake and clutch pedals with the stems that hold every pad, and the
 * fittings of the steering wheel and its column.
 */
export function declareCarControls(
  l: ICarLayout,
  cockpit?: ICarCockpit,
): ICarGroup {
  const { steeringDiameter, steeringAngle, lockTurns, pedalTravel } = l.d;
  const { footOffset, footLength } = l.d;
  const { steering, pedal } = l.build;
  const rim = { part: "steering-rim" };
  const radius: Bind<number> = {
    operator: "*",
    left: 0.5,
    right: steeringDiameter,
  };
  const spoke: Bind<number> = {
    operator: "*",
    left: -1,
    right: radius,
  } as const;
  const lean: Bind<number> = {
    operator: "*",
    left: -1,
    right: l.pedal,
  } as const;
  const ball = l.d.seatAft;
  const ballFloor = shiftCarAnchor(l.at.seat, { z: ball });
  const heel: Bind<IAutoMovieModelAnchor> = {
    part: null,
    cast: {
      from: {
        ...ballFloor,
        turn: { x: lean },
        reach: { z: scaled(-1, footLength) },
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
                  offset: footOffset,
                },
              ]
            : []),
        ];
  const fittings =
    cockpit === undefined
      ? undefined
      : declareCarSteeringFittings(l, cockpit.start);
  const stems =
    cockpit === undefined
      ? undefined
      : declareCarPedalStems(l, [
          "pedal-accelerator",
          ...pedals.map(({ part }) => part),
        ]);
  return {
    parts: [
      {
        id: "steering-rim",
        shape: {
          type: "tube",
          stations: [scaled<never>(-0.5, steering.rim), scaled<never>(0.5, steering.rim)].map((y) => ({
            y,
            outer: radius,
            inner: { operator: "-" as const, left: radius, right: steering.rim },
          })),
        },
        ...l.looks.dark,
      },
      ...declareBars<CarDimension>([
        {
          id: "steering-column",
          radius: steering.column,
          from: { ...rim, offset: { y: scaled<never>(-1, steering.length) } },
          to: rim,
          ...l.looks.grey,
        },
        {
          id: "steering-spoke",
          radius: steering.spoke,
          from: { ...rim, offset: { x: spoke } },
          to: { ...rim, offset: { x: radius } },
          ...l.looks.metal,
        },
      ]),
      ...(fittings?.parts ?? []),
      ...(stems?.parts ?? []),
      {
        id: "pedal-accelerator",
        shape: {
          type: "box",
          width: pedal.accelerator.width,
          height: pedal.thickness,
          depth: pedal.accelerator.depth,
        },
        ...l.looks.dark,
      },
      ...pedals.map(({ part }) => ({
        id: part,
        shape: {
          type: "box" as const,
          width: pedal.foot.width,
          height: pedal.thickness,
          depth: pedal.foot.depth,
        },
        ...l.looks.dark,
      })),
    ],
    fits: [
      {
        parts: ["steering-rim", "steering-spoke"],
        depth: larger(scaled<never>(0.5, steering.rim), steering.spoke),
      },
      {
        parts: ["steering-column", "steering-spoke"],
        depth: larger(steering.column, steering.spoke),
      },
      ...(fittings?.fits ?? []),
      ...(stems?.fits ?? []),
    ],
    connections: [
      {
        // The wheel's plane leans from upright, its face toward the driver.
        parent: {
          ...shiftCarAnchor(l.at.seat, {
            x: l.driver,
            y: l.d.steeringHeight,
            z: difference(ball, l.d.steeringAft),
          }),
          turn: { x: { operator: "-", left: steeringAngle, right: 90 } },
        },
        child: rim,
      },
      {
        // Up the pedal plane from the heel point to the ball of foot.
        parent: {
          ...sole(difference(l.driver, footOffset)),
          turn: { x: lean },
          reach: { z: footLength },
        },
        child: { part: "pedal-accelerator" },
      },
      ...pedals.map(({ part, offset }) => ({
        parent: {
          ...sole(sum(l.driver, offset)),
          turn: { x: lean },
          reach: { z: footLength },
        },
        child: { part },
      })),
      ...(fittings?.connections ?? []),
      ...(stems?.connections ?? []),
    ],
    joints: touching([
      {
        id: "wheel",
        kind: "hinge",
        label: "wheel",
        at: rim,
        carries: [
          "steering-rim",
          "steering-spoke",
          ...(cockpit === undefined ? [] : ["steering-hub"]),
        ],
        rides: null,
        aperture: steering.rim,
        radius,
        travel: { operator: "*", left: 180, right: lockTurns },
        reverse: { operator: "*", left: 180, right: lockTurns },
      },
      {
        id: "accelerator",
        kind: "slider",
        axis: PRESSED,
        label: "pedal",
        at: { part: "pedal-accelerator", align: { y: "max" } },
        carries: [
          "pedal-accelerator",
          ...(cockpit === undefined ? [] : ["pedal-accelerator-stem"]),
        ],
        rides: null,
        width: pedal.accelerator.width,
        depth: pedal.accelerator.depth,
        travel: pedalTravel,
      },
      ...pedals.map(
        ({ id, part }) =>
          ({
            id,
            kind: "slider",
            axis: PRESSED,
            label: "pedal",
            at: { part, align: { y: "max" } },
            carries: [part, `${part}-stem`],
            rides: null,
            width: pedal.foot.width,
            depth: pedal.foot.depth,
            travel: pedalTravel,
          }) as const,
      ),
      ...(fittings?.joints ?? []),
    ]),
    sites: [
      ...(fittings?.sites ?? []),
      {
        id: "rightSteeringGrip",
        symmetry: "round",
        at: {
          ...rim,
          offset: { x: spoke },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: steering.rim,
      },
      {
        id: "topSteeringGrip",
        symmetry: "round",
        at: {
          ...rim,
          offset: { z: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: steering.rim,
      },
      {
        id: "leftSteeringGrip",
        symmetry: "round",
        at: {
          ...rim,
          offset: { x: radius },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        aperture: steering.rim,
      },
      ...(
        [
          [
            "driverLeftRest",
            sum(l.driver, footOffset),
          ],
          [
            "passengerLeftRest",
            sum(l.passenger, footOffset),
          ],
          [
            "passengerRightRest",
            difference(l.passenger, footOffset),
          ],
        ] as const
      ).map(
        ([id, x]) =>
          ({
            id,
            at: sole(x),
          }) as const,
      ),
    ],
  };
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;
