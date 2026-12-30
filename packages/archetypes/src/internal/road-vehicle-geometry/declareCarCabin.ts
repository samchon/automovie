import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };
const AFT = { x: 0, y: 0, z: -1 };

/**
 * The console with its gear selector and the parking brake's lever or button,
 * and the rear-view mirror under the roof.
 */
export function declareCarCabin(
  l: ICarLayout,
  parkingBrake: "lever" | "button",
): ICarGroup {
  const { gear, parking, mirror } = l.build;
  const stand = l.build.console;
  const lever: boolean = parkingBrake === "lever";
  const roof: Bind<number> = difference(l.top, l.floor);
  const mirrorFoot: Bind<number> = difference(roof, mirror.below);
  const onConsole = { part: "console", align: { y: "max" } } as const;
  const gearFoot = { ...onConsole, offset: { z: gear.ahead } } as const;
  const gearHead = {
    ...onConsole,
    offset: { y: gear.height, z: gear.ahead },
  } as const;
  // The lever rises forward, so that its sleeve stands off the console.
  const brakeFoot = {
    ...onConsole,
    offset: { x: parking.beside, z: scaled<never>(-1, parking.behind) },
  } as const;
  const brakeHead = {
    ...onConsole,
    offset: { x: parking.beside, y: parking.rise, z: parking.ahead },
  } as const;
  const mirrorAt = (y: Bind<number>): Bind<IAutoMovieModelAnchor> =>
    shiftCarAnchor(l.at.seat, { y, z: mirror.ahead });
  const boxes = declareBoxes<CarDimension>([
    {
      id: "console",
      size: [stand.width, stand.height, stand.length],
      on: shiftCarAnchor(l.at.seat, { z: stand.ahead }),
      by: { y: "min" },
      ...l.looks.dark,
    },
    {
      id: "mirror-rear-housing",
      size: mirror.housing,
      on: mirrorAt(mirrorFoot),
      by: { y: "max" },
      ...l.looks.dark,
    },
    {
      id: "mirror-rear",
      size: [mirror.width, mirror.height, mirror.glass],
      on: { part: "mirror-rear-housing", align: { z: "min" } },
      by: { z: "max" },
      ...l.looks.glass,
    },
    ...(lever
      ? []
      : [
          {
            // Its foot stays off the console, so that it can go in.
            id: "parking-button",
            size: parking.button,
            on: { ...brakeFoot, offset: { ...brakeFoot.offset, y: l.d.buttonPress } },
            by: { y: "min" as const },
            ...l.looks.metal,
          },
        ]),
  ]);
  return {
    parts: [
      ...boxes.parts,
      ...declareBars<CarDimension>([
        {
          id: "gear-lever",
          radius: gear.radius,
          from: gearFoot,
          to: gearHead,
          ...l.looks.metal,
        },
        {
          id: "gear-knob",
          radius: gear.knob,
          from: gearHead,
          to: {
            ...onConsole,
            offset: { y: sum<never>(gear.height, gear.knobLength), z: gear.ahead },
          },
          ...l.looks.dark,
        },
        ...(lever
          ? [
              {
                id: "parking-lever",
                radius: parking.radius,
                from: brakeFoot,
                to: brakeHead,
                ...l.looks.metal,
              },
              {
                id: "parking-grip",
                radius: parking.sleeve,
                from: {
                  part: "parking-lever",
                  align: { y: { share: parking.sleeveStart } },
                },
                to: brakeHead,
                ...l.looks.dark,
              },
            ]
          : []),
        {
          // Its head goes into the roof's lower half.
          id: "mirror-stem",
          radius: mirror.stem,
          from: mirrorAt(difference(roof, scaled<never>(0.5, l.build.sheet.roof))),
          to: mirrorAt(mirrorFoot),
          ...l.looks.dark,
        },
      ]),
    ],
    fits: [
      {
        parts: ["mirror-stem", "roof"],
        depth: scaled<never>(0.5, l.build.sheet.roof),
      },
      ...(lever
        ? [
            {
              parts: ["parking-lever", "parking-grip"],
              depth: larger(parking.radius, parking.sleeve),
            },
            {
              parts: ["parking-lever", "console"],
              depth: parking.radius,
            },
          ]
        : []),
    ],
    connections: boxes.connections,
    joints: [
      {
        id: "gearSelector",
        kind: "hinge",
        at: { ...gearFoot, facing: { out: { x: 1, y: 0, z: 0 }, along: UP } },
        travel: l.d.gearSwing,
        reverse: l.d.gearSwing,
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
            travel: l.d.parkingSwing,
            carries: ["parking-lever", "parking-grip"],
            rides: null,
          }
        : {
            id: "parkingBrakeButton",
            kind: "slider",
            axis: PRESSED,
            label: "button",
            at: { part: "parking-button", align: { y: "max" } },
            travel: l.d.buttonPress,
            carries: ["parking-button"],
            rides: null,
          },
    ],
    sites: [
      {
        id: "gearKnob",
        symmetry: "round",
        at: { part: "gear-knob" },
        aperture: scaled<never>(2, gear.knob),
      },
      ...(lever
        ? [
            {
              id: "parkingBrakeGrip" as const,
              symmetry: "round" as const,
              at: {
                part: "parking-grip",
                axes: "model" as const,
                facing: { out: UP, along: "y" as const },
              },
              aperture: scaled<never>(2, parking.sleeve),
              length: parking.grip,
            },
          ]
        : []),
      {
        id: "rearviewMirror",
        at: {
          part: "mirror-rear",
          align: { z: "min" },
          facing: { out: AFT, along: { x: -1, y: 0, z: 0 } },
        },
        width: mirror.width,
        depth: mirror.height,
      },
    ],
  };
}
