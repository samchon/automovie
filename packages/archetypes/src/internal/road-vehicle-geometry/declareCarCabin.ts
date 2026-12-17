import { boxBetween } from "../vehicle-structures/boxBetween";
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

const UP = { x: 0, y: 1, z: 0 };

/** A seat cushion's depth, metres. */
const DEPTH: number = 0.48;

/**
 * The front pair of seats and, except in a van, the rear bench, each with its
 * reclining back.
 */
export function declareCarSeats(l: ICarLayout): ICarGroup {
  const seats = [
    {
      id: "driverSeat",
      name: "driver",
      x: l.driver,
      rear: l.seat - CAR_RECIPE_BACK_OFFSET,
      width: 0.5,
      holds: {
        footrests: { left: "driverLeftRest", right: "accelerator" },
        handholds: { right: "rightSteeringGrip" },
      },
    },
    {
      id: "passengerSeat",
      name: "passenger",
      x: -l.driver,
      rear: l.seat - CAR_RECIPE_BACK_OFFSET,
      width: 0.5,
      holds: {
        footrests: { left: "passengerLeftRest", right: "passengerRightRest" },
      },
    },
    {
      id: "rearSeat",
      name: "rear",
      x: 0,
      rear: l.seat - CAR_RECIPE_ROW_PITCH - CAR_RECIPE_BACK_OFFSET,
      width: l.d.width - 0.3,
      holds: {},
    },
  ] as const;
  const rows = seats.slice(0, l.kind === "van" ? 2 : 3);
  return {
    ...declareBoxes(
      rows.flatMap(({ name, x, rear, width }) => [
        boxBetween(
          `cushion-${name}`,
          [x - width / 2, x + width / 2],
          [l.cushion - 0.12, l.cushion],
          [rear, rear + DEPTH],
          CAR_LOOKS.cloth,
        ),
        boxBetween(
          `backrest-${name}`,
          [x - width / 2, x + width / 2],
          [l.cushion, l.cushion + CAR_RECIPE_BACK_HEIGHT],
          [rear - CAR_RECIPE_BACK_DEPTH, rear],
          CAR_LOOKS.cloth,
        ),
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
  const radius: number = steeringDiameter / 2;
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
          from: { ...rim, offset: { x: -radius, y: 0.02 } },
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
          part: null,
          offset: {
            x: l.driver,
            y: l.floor + CAR_RECIPE_WHEEL_HEIGHT,
            z: l.ball - CAR_RECIPE_WHEEL_AFT,
          },
          turn: { x: steeringAngle - 90 },
        },
        child: rim,
      },
      {
        // Up the pedal plane from the heel point to the ball of foot.
        parent: {
          part: null,
          offset: { x: l.driver - CAR_RECIPE_FOOT, y: l.floor, z: l.heel },
          turn: { x: -l.pedal },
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
        travel: lockTurns * 180,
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
          offset: { x: -radius },
          facing: { out: UP, along: { x: 0, y: 0, z: 1 } },
        },
        grip: "power",
        aperture: 0.03,
      },
      ...(
        [
          ["driverLeftRest", l.driver + CAR_RECIPE_FOOT],
          ["passengerLeftRest", CAR_RECIPE_FOOT - l.driver],
          ["passengerRightRest", -l.driver - CAR_RECIPE_FOOT],
        ] as const
      ).map(
        ([id, x]) =>
          ({
            id,
            kind: "surface",
            at: { part: null, offset: { x, y: l.floor, z: l.heel } },
          }) as const,
      ),
    ],
  };
}
