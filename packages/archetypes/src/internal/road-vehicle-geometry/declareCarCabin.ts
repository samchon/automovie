import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };
const AFT = { x: 0, y: 0, z: -1 };

/** The rear-view glass's width and height, metres. */
const GLASS = { width: 0.235, height: 0.06 } as const;

/** The mirror's station ahead of the front seating reference point, metres. */
const MIRROR: number = 0.35;

/** Radius of the parking brake's sleeve, metres. */
const SLEEVE: number = 0.016;

/** Where the sleeve starts along the parking brake's lever, as a share. */
const SLEEVE_START: number = 0.5;

/** The parking brake's button: its size and how far it goes in, metres. */
const SWITCH = { size: [0.028, 0.008, 0.024], press: 0.003 } as const;

/**
 * The console with its gear selector and the parking brake's lever or button,
 * and the rear-view mirror under the roof. Every place is an authored offset
 * from the seats, the floor and the roof.
 */
export function declareCarCabin(
  l: ICarLayout,
  parkingBrake: "lever" | "button",
): ICarGroup {
  const lever: boolean = parkingBrake === "lever";
  const roof: Bind<number> = difference(l.top, l.floor);
  const mirrorFoot: Bind<number> = difference(roof, 0.12);
  const onConsole = { part: "console", align: { y: "max" } } as const;
  const gearFoot = { ...onConsole, offset: { z: 0.15 } } as const;
  const gearHead = { ...onConsole, offset: { y: 0.16, z: 0.15 } } as const;
  // The lever rises forward, so that a fist closes round it over the console.
  const brakeFoot = { ...onConsole, offset: { x: 0.05, z: -0.15 } } as const;
  const brakeHead = {
    ...onConsole,
    offset: { x: 0.05, y: 0.09, z: 0.05 },
  } as const;
  const mirrorAt = (y: Bind<number>): Bind<IAutoMovieModelAnchor> =>
    shiftCarAnchor(l.at.seat, { y, z: MIRROR });
  const boxes = declareBoxes<CarDimension>([
    {
      id: "console",
      size: [0.16, 0.3, 0.6],
      on: shiftCarAnchor(l.at.seat, { z: 0.15 }),
      by: { y: "min" },
      ...CAR_LOOKS.dark,
    },
    {
      id: "mirror-rear-housing",
      size: [0.25, 0.075, 0.025],
      on: mirrorAt(mirrorFoot),
      by: { y: "max" },
      ...CAR_LOOKS.dark,
    },
    {
      id: "mirror-rear",
      size: [GLASS.width, GLASS.height, 0.004],
      on: { part: "mirror-rear-housing", align: { z: "min" } },
      by: { z: "max" },
      ...CAR_LOOKS.glass,
    },
    ...(lever
      ? []
      : [
          {
            // Its foot stays off the console, so that it can go in.
            id: "parking-button",
            size: SWITCH.size,
            on: { ...brakeFoot, offset: { ...brakeFoot.offset, y: SWITCH.press } },
            by: { y: "min" as const },
            ...CAR_LOOKS.metal,
          },
        ]),
  ]);
  return {
    parts: [
      ...boxes.parts,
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
        ...(lever
          ? [
              {
                id: "parking-lever",
                radius: 0.01,
                from: brakeFoot,
                to: brakeHead,
                ...CAR_LOOKS.metal,
              },
              {
                id: "parking-grip",
                radius: SLEEVE,
                from: {
                  part: "parking-lever",
                  align: { y: { share: SLEEVE_START } },
                },
                to: brakeHead,
                ...CAR_LOOKS.dark,
              },
            ]
          : []),
        {
          // Its head goes into the roof's lower half.
          id: "mirror-stem",
          radius: 0.006,
          from: mirrorAt(difference(roof, 0.02)),
          to: mirrorAt(mirrorFoot),
          ...CAR_LOOKS.dark,
        },
      ]),
    ],
    connections: boxes.connections,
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
      lever
        ? {
            id: "parkingBrake",
            kind: "hinge",
            at: {
              ...brakeFoot,
              facing: { out: { x: -1, y: 0, z: 0 }, along: UP },
            },
            travel: 30,
            carries: ["parking-lever", "parking-grip"],
            rides: null,
          }
        : {
            id: "parkingBrakeButton",
            kind: "button",
            at: { part: "parking-button", align: { y: "max" } },
            travel: SWITCH.press,
            carries: ["parking-button"],
            rides: null,
          },
    ],
    sites: [
      {
        id: "gearKnob",
        kind: "handle",
        symmetry: "round",
        at: { part: "gear-knob" },
        grip: "power",
        aperture: 0.05,
      },
      ...(lever
        ? [
            {
              id: "parkingBrakeGrip" as const,
              kind: "handle" as const,
              symmetry: "round" as const,
              at: {
                part: "parking-grip",
                axes: "model" as const,
                facing: { out: UP, along: "y" as const },
              },
              grip: "power" as const,
              aperture: 2 * SLEEVE,
              length: 0.1,
            },
          ]
        : []),
      {
        id: "rearviewMirror",
        kind: "surface",
        at: {
          part: "mirror-rear",
          align: { z: "min" },
          facing: { out: AFT, along: { x: -1, y: 0, z: 0 } },
        },
        width: GLASS.width,
        depth: GLASS.height,
      },
    ],
  };
}
