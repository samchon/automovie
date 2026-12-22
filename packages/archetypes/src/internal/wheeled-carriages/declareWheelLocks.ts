import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWheelchair } from "../../models/vehicles/land/AutoMovieArchetypeWheelchair";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { declareBars } from "../vehicle-structures/declareBars";
import type { IWheelchairFittings } from "./IWheelchairFittings";

type Dimension = AutoMovieArchetypeWheelchair.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Authored radius of the round shoe that presses on the tyre, metres. */
const SHOE: number = 0.012;

/** Authored clear way between the resting shoe and the tyre, metres. */
const THROW: number = 0.03;

/**
 * Authored height of the lever's pivot above the wheel's axle, metres.
 *
 * With `THROW` and `REACH` it makes a right triangle, 72, 30 and 78 mm, so the
 * locked shoe stands at the axle's height, where the tyre reaches farthest.
 */
const HEEL: number = 0.072;

/** Authored distance from the lever's pivot down to its shoe, metres. */
const REACH: number = 0.078;

/** Authored length of the sleeve a hand closes on at the lever's top, metres. */
const SLEEVE: number = 0.1;

/** Authored radius of that sleeve, metres. */
const SLEEVE_RADIUS: number = 0.012;

/** Authored height of the lever's top above the seat's front edge, metres. */
const TOP: number = 0.02;

/** Half the tyre's width: its middle lies this far inside the overall width. */
const TYRE_MIDDLE: number = 0.015;

/**
 * A push-to-lock lever ahead of each rear tyre, on a bracket from the caster's
 * fork. Its top goes forward and its shoe rearward, until the shoe bears on
 * the tyre at the axle's height.
 */
export function declareWheelLocks(): IWheelchairFittings {
  const wheel: Value = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  const seatHeight = quantity<Dimension>("seatHeight");
  const middle: Value = difference(
    scaled(0.5, quantity<Dimension>("width")),
    TYRE_MIDDLE,
  );
  const pivotHeight: Value = sum(wheel, HEEL);
  const station: Value = sum(wheel, SHOE + THROW);
  const top: Value = sum(seatHeight, TOP);
  const sides = [
    { side: "left", sign: 1 },
    { side: "right", sign: -1 },
  ] as const;
  const at = (sign: number, y: Value) => ({
    part: null,
    offset: { x: scaled(sign, middle), y, z: station },
  });
  return {
    parts: declareBars<Dimension>(
      sides.flatMap(({ side, sign }) => [
        {
          id: `lock-bracket-${side}`,
          color: "#55595f",
          radius: 0.006,
          from: {
            part: null,
            offset: {
              x: scaled(sign / 2, quantity<Dimension>("seatWidth")),
              y: pivotHeight,
              z: quantity<Dimension>("seatDepth"),
            },
          },
          to: at(sign, pivotHeight),
        },
        {
          id: `lock-lever-${side}`,
          color: "#c9ced3",
          radius: 0.007,
          from: at(sign, difference(pivotHeight, REACH)),
          to: at(sign, top),
        },
        {
          id: `lock-shoe-${side}`,
          color: "#c9ced3",
          radius: SHOE,
          from: {
            part: `lock-lever-${side}`,
            align: { y: "min" as const },
            axes: "model" as const,
            offset: { x: -TYRE_MIDDLE },
          },
          to: {
            part: `lock-lever-${side}`,
            align: { y: "min" as const },
            axes: "model" as const,
            offset: { x: TYRE_MIDDLE },
          },
        },
        {
          id: `lock-grip-${side}`,
          color: "#22262b",
          surface: "rubber" as const,
          radius: SLEEVE_RADIUS,
          from: at(sign, difference(top, SLEEVE)),
          to: at(sign, top),
        },
      ]),
    ),
    connections: [],
    joints: sides.map(({ side, sign }) => ({
      id: `${side}WheelLock` as const,
      kind: "hinge" as const,
      at: {
        ...at(sign, pivotHeight),
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
      },
      travel: {
        point: { part: `lock-shoe-${side}` },
        plane: {
          part: null,
          offset: { z: sum(wheel, SHOE) },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      carries: [
        `lock-lever-${side}`,
        `lock-shoe-${side}`,
        `lock-grip-${side}`,
      ],
      rides: null,
    })),
    sites: sides.map(({ side }) => ({
      // The palm pushes the lever from behind, so the grip looks rearward.
      id: `${side}WheelLockGrip` as const,
      kind: "handle" as const,
      symmetry: "round" as const,
      at: {
        part: `lock-grip-${side}`,
        axes: "model" as const,
        facing: { out: { x: 0, y: 0, z: -1 }, along: "y" as const },
      },
      grip: "power" as const,
      aperture: 2 * SLEEVE_RADIUS,
      length: SLEEVE,
    })),
  };
}
