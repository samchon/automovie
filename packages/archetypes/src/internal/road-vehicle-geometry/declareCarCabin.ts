import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };
const AHEAD = { x: 0, y: 0, z: 1 };
const AFT = { x: 0, y: 0, z: -1 };

/**
 * The console with its gear selector and parking brake, the rear-view mirror
 * and a belt tongue, buckle and anchor per seat. Every place is an authored
 * offset from the seats, the floor and the roof.
 */
export function declareCarCabin(l: ICarLayout): ICarGroup {
  const { top, floor, at } = l;
  const roof: Bind<number> = { operator: "-", left: top, right: floor };
  const tunnel = declareBoxes<CarDimension>([
    {
      id: "console",
      size: [0.16, 0.3, 0.6],
      on: shiftCarAnchor(at.seat, { z: 0.15 }),
      by: { y: "min" },
      ...CAR_LOOKS.dark,
    },
  ]);
  const onConsole = { part: "console", align: { y: "max" } } as const;
  const gearFoot = { ...onConsole, offset: { z: 0.15 } } as const;
  const gearHead = { ...onConsole, offset: { y: 0.16, z: 0.15 } } as const;
  const brakeFoot = { ...onConsole, offset: { x: 0.05, z: -0.15 } } as const;
  const brakeHead = { ...onConsole, offset: { x: 0.05, y: 0.05, z: 0.05 } } as const;
  const mirrorStem: Bind<number> = { operator: "-", left: roof, right: 0.02 };
  const mirrorFoot: Bind<number> = { operator: "-", left: roof, right: 0.12 };
  const near: "max" | "min" = l.driver > 0 ? "max" : "min";
  const far: "max" | "min" = l.driver > 0 ? "min" : "max";
  const seats: readonly {
    name: "driver" | "passenger" | "rear";
    outer: "max" | "min";
  }[] = [
    { name: "driver", outer: near },
    { name: "passenger", outer: far },
    ...(l.kind === "van"
      ? []
      : [{ name: "rear" as const, outer: "max" as const }]),
  ];
  const mirror = declareBoxes<CarDimension>([
    {
      id: "mirror-rear",
      size: [0.24, 0.07, 0.02],
      on: shiftCarAnchor(at.seat, { y: mirrorFoot, z: 0.5 }),
      by: { y: "max" },
      ...CAR_LOOKS.glass,
    },
  ]);
  const belts = seats.map(({ name, outer }): ICarGroup => {
    const inner = outer === "max" ? "min" : "max";
    const sign = outer === "max" ? 1 : -1;
    const tongue = `belt-tongue-${name}`;
    const buckle = `belt-buckle-${name}`;
    const anchor = {
      part: `backrest-${name}`,
      align: { x: outer, y: "max", z: "max" },
      offset: { y: -0.05 },
    } as const;
    const stowed = {
      part: tongue,
      align: { y: "max" },
    } as const;
    const boxes = declareBoxes<CarDimension>([
      {
        id: tongue,
        size: [0.04, 0.06, 0.015],
        on: {
          part: `backrest-${name}`,
          align: { x: outer, y: "center", z: "max" },
          offset: { x: -sign * 0.03 },
        },
        by: { z: "min" },
        ...CAR_LOOKS.metal,
      },
      {
        id: buckle,
        size: [0.035, 0.07, 0.05],
        on: {
          part: `cushion-${name}`,
          align: { x: inner, y: "max", z: "min" },
          offset: { x: sign * 0.04, z: 0.1 },
        },
        by: { y: "min" },
        ...CAR_LOOKS.dark,
      },
    ]);
    return {
      parts: [
        ...boxes.parts,
        ...declareBars<CarDimension>([
          {
            id: `belt-strap-${name}`,
            radius: 0.006,
            from: anchor,
            to: stowed,
            ...CAR_LOOKS.dark,
          },
        ]),
      ],
      connections: boxes.connections,
      sites: [
        {
          id: `${name}SeatbeltAnchor`,
          kind: "hook",
          at: { ...anchor, facing: { out: AHEAD, along: UP } },
        },
        {
          id: `${name}SeatbeltTongue`,
          kind: "handle",
          symmetry: "none",
          at: { ...stowed, facing: { out: AHEAD, along: UP } },
          grip: "precision",
          aperture: 0.015,
          length: 0.04,
        },
        {
          id: `${name}SeatbeltBuckle`,
          kind: "socket",
          at: { part: buckle, align: { y: "max" } },
        },
      ],
    };
  });
  return {
    parts: [
      ...tunnel.parts,
      ...declareBars<CarDimension>([
        {
          id: "gear-lever",
          radius: 0.012,
          from: gearFoot,
          to: gearHead,
          ...CAR_LOOKS.metal,
        },
        {
          id: "gear-knob",
          radius: 0.025,
          from: gearHead,
          to: { ...onConsole, offset: { y: 0.21, z: 0.15 } },
          ...CAR_LOOKS.dark,
        },
        {
          id: "parking-lever",
          radius: 0.012,
          from: brakeFoot,
          to: brakeHead,
          ...CAR_LOOKS.dark,
        },
        {
          id: "mirror-stem",
          radius: 0.006,
          from: shiftCarAnchor(at.seat, { y: mirrorStem, z: 0.5 }),
          to: shiftCarAnchor(at.seat, { y: mirrorFoot, z: 0.5 }),
          ...CAR_LOOKS.dark,
        },
      ]),
      ...mirror.parts,
      ...belts.flatMap((belt) => belt.parts),
    ],
    connections: [
      ...tunnel.connections,
      ...mirror.connections,
      ...belts.flatMap((belt) => belt.connections ?? []),
    ],
    joints: [
      {
        id: "gearSelector",
        kind: "hinge",
        at: { ...gearFoot, facing: { out: { x: 1, y: 0, z: 0 }, along: UP } },
        travel: 15,
        reverse: 15,
        carries: ["gear-lever", "gear-knob"],
        rides: null,
      },
      {
        id: "parkingBrake",
        kind: "hinge",
        at: { ...brakeFoot, facing: { out: { x: -1, y: 0, z: 0 }, along: UP } },
        travel: 30,
        carries: ["parking-lever"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "gearKnob",
        kind: "handle",
        symmetry: "round",
        at: { part: "gear-knob", align: { y: "center" } },
        rides: "gearSelector",
        grip: "power",
        aperture: 0.05,
      },
      {
        id: "parkingBrakeGrip",
        kind: "handle",
        symmetry: "round",
        at: { part: "parking-lever", align: { y: "max" } },
        rides: "parkingBrake",
        grip: "power",
        aperture: 0.024,
        length: 0.1,
      },
      {
        id: "rearviewMirror",
        kind: "surface",
        at: {
          part: "mirror-rear",
          align: { z: "min" },
          facing: { out: AFT, along: { x: -1, y: 0, z: 0 } },
        },
        width: 0.24,
        depth: 0.07,
      },
      ...belts.flatMap((belt) => belt.sites ?? []),
    ],
  };
}
