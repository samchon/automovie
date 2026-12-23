import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { AXLE } from "./AXLE";
import { PRAM_BANDS } from "./PRAM_BANDS";
import { PRAM_UNITS } from "./PRAM_UNITS";
import { PRAM_WHEEL_WIDTH } from "./PRAM_WHEEL_WIDTH";
import { UPRIGHT } from "./UPRIGHT";
import { declareTrayWalls } from "./declareTrayWalls";

type Dim = AutoMovieArchetypePram.Dimension;
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, Dim>;

const POSITIVE_LENGTH: IAutoMovieModelLimit<Dim> = {
  required: true,
  minimum: 0,
  maximum: null,
  open: "minimum",
  unit: "m",
  source: "Authored pram bassinet or push-bar measurement in metres.",
};

/** Authored thickness of the bassinet's walls, metres. */
const WALL: number = 0.02;

/** Authored thickness of the brake's pedal, metres. */
const PEDAL: number = 0.012;

/** Authored room between a leg and the wheel beside it, metres. */
const BESIDE: number = 0.005;

/** The bassinet's two sides, left at +X. */
const SIDES = [
  { side: "Left", edge: "max", sign: 1 },
  { side: "Right", edge: "min", sign: -1 },
] as const;

/** Its two ends, front at +Z. */
const ENDS = [
  { end: "front", edge: "max", sign: 1 },
  { end: "back", edge: "min", sign: -1 },
] as const;

/** A bassinet on a four-wheeled chassis, pushed by a bar at its back. */
export function createPramArchetype(
  params: AutoMovieArchetypePram.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypePram.Affordance, Dim> {
  const { location, id, brake, size, wheelWidth = PRAM_WHEEL_WIDTH, ...measures } = params;
  const fixed = { ...measures, wheelWidth };
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const handleHeight = { dimension: "handleHeight" } as const;
  const mass = { dimension: "mass" } as const;
  const clearance = { dimension: "clearance" } as const;
  const depth = { dimension: "depth" } as const;
  const floor = { dimension: "floor" } as const;
  const reach = { dimension: "reach" } as const;
  const grip = { dimension: "grip" } as const;

  const thickness = { dimension: "wheelWidth" } as const;
  const frontRadius = scaled(0.5, { dimension: "frontWheelDiameter" } as const);
  const rearRadius = scaled(0.5, { dimension: "rearWheelDiameter" } as const);
  const gripRadius: Bind<number> = { operator: "*", left: 0.5, right: grip };
  // The whole length runs from the push bar's back over its reach, the bassinet
  // and the front wheels, whose axle lies under the bassinet's front.
  const bed: Bind<number> = difference(
    difference(length, reach),
    sum(frontRadius, gripRadius),
  );
  const ahead: Bind<number> = { operator: "*", left: 0.5, right: bed };
  const behind: Bind<number> = {
    operator: "-",
    left: { operator: "*", left: -0.5, right: bed },
    right: reach,
  };
  // The bassinet's outside, as wide as between the wheels.
  const across: Bind<number> = difference(width, scaled(2, thickness));
  // From one leg's middle to the other's, each beside its wheel.
  const barLength: Bind<number> = difference(across, sum(grip, 2 * BESIDE));
  const rise: Bind<number> = { operator: "-", left: depth, right: floor };
  const cloth = { color: "#3a4a6b" };
  const walls = declareTrayWalls<Dim>({
    floor: "bassinet",
    width: across,
    depth: bed,
    rise,
    wall: WALL,
    finish: cloth,
  });
  return {
    type: "model",
    location,
    id: id ?? "pram",
    name: "pram",
    draw: {
      family: "pram",
      units: PRAM_UNITS,
      seed,
      fixed,
      choices: { size: specimenChoice<Dim>(size, PRAM_BANDS, PRAM_UNITS) },
      limits: {
        wheelWidth: { ...POSITIVE_LENGTH, source: "Measure a wheel's thickness with its tyre." },
        clearance: { ...POSITIVE_LENGTH, source: "Authored bassinet clearance above rear wheels." },
        depth: { ...POSITIVE_LENGTH, source: "Authored bassinet depth." },
        floor: {
          ...POSITIVE_LENGTH,
          maximum: "depth",
          open: "both",
          source: "Authored bassinet floor height inside depth.",
        },
        reach: {
          ...POSITIVE_LENGTH,
          maximum: "length",
          open: "both",
          source: "Authored push-bar reach behind the bassinet.",
        },
        grip: { ...POSITIVE_LENGTH, source: "Authored push-bar diameter." },
      },
      constraints: [
        {
          terms: { length: 1, reach: -1, frontWheelDiameter: -0.5, grip: -0.5 },
          minimum: 2.5 * WALL,
          reason: "Bassinet interior must leave positive length ahead of the push bar.",
        },
        {
          terms: { width: 1, wheelWidth: -2, grip: -1 },
          minimum: 2.5 * WALL,
          reason: "The bassinet's interior lies between the wheels.",
        },
        {
          terms: { reach: 1, grip: 0.5, rearWheelDiameter: -0.5 },
          minimum: 0,
          reason: "The rear wheels stand under the push bar's reach.",
        },
      ],
    },
    parts: [
      ...(
        [
          ["frontLeftWheel", 1, 1, frontRadius],
          ["frontRightWheel", -1, 1, frontRadius],
          ["backLeftWheel", 1, -1, rearRadius],
          ["backRightWheel", -1, -1, rearRadius],
        ] as const
      ).map(([wheel, side, end, radius]): Bind<IAutoMovieModelElement> => {
        const z: Bind<number> = { operator: "*", left: end, right: ahead };
        // The whole width runs over the wheels' outer faces.
        const outer = scaled(side / 2, width);
        const inner = scaled(side / 2, across);
        return {
          id: wheel,
          shape: {
            type: "strut",
            radius,
            from: {
              part: null,
              offset: { x: side > 0 ? inner : outer, y: radius, z },
            },
            to: {
              part: null,
              offset: { x: side > 0 ? outer : inner, y: radius, z },
            },
          },
          color: "#1d1f22",
        };
      }),
      {
        // The floor, whose top is the bed.
        id: "bassinet",
        shape: { type: "box", width: across, height: floor, depth: bed },
        ...cloth,
      },
      ...walls.parts,
      ...ENDS.map(({ end }): Bind<IAutoMovieModelElement> => ({
        id: `${end}Axle`,
        shape: {
          type: "strut",
          radius: gripRadius,
          from: { part: `${end}RightWheel` },
          to: { part: `${end}LeftWheel` },
        },
        color: "#8a8d91",
      })),
      // A leg stands on each axle inside its wheel, under the corner of the bassinet.
      ...ENDS.flatMap(({ end, edge, sign }) =>
        SIDES.map(({ side, edge: outer, sign: outward }): Bind<IAutoMovieModelElement> => ({
          id: `${end}${side}Leg`,
          shape: {
            type: "strut",
            radius: gripRadius,
            from: {
              part: `${end}Axle`,
              axes: "model",
              offset: { x: { operator: "*", left: outward / 2, right: barLength } },
            },
            to: {
              part: "bassinet",
              align: { x: outer, y: "min", z: edge },
              offset: { x: -outward * WALL, z: -sign * WALL },
            },
          },
          color: "#8a8d91",
        })),
      ),
      ...(
        [
          ["leftPushRod", "leftWall", "min", 1],
          ["rightPushRod", "rightWall", "max", -1],
        ] as const
      ).map(([rod, wall, inner, side]): Bind<IAutoMovieModelElement> => ({
        id: rod,
        shape: {
          type: "strut",
          radius: gripRadius,
          from: { part: wall, align: { x: inner, y: "max", z: "min" } },
          to: {
            part: null,
            offset: {
              x: { operator: "*", left: side / 2, right: barLength },
              y: handleHeight,
              z: behind,
            },
          },
        },
        color: "#8a8d91",
      })),
      {
        id: "bar",
        shape: {
          type: "strut",
          radius: gripRadius,
          from: { part: "rightPushRod", align: { y: "max" } },
          to: { part: "leftPushRod", align: { y: "max" } },
        },
        color: "#2c2f33",
      },
      ...(brake === undefined
        ? []
        : [
            {
              id: "brakeLever",
              shape: {
                type: "box" as const,
                width: brake.pedalWidth,
                height: PEDAL,
                depth: brake.pedalLength,
              },
              color: "#2c2f33",
            },
          ]),
    ],
    connections: [
      ...(brake === undefined
        ? []
        : [
            {
              // The pedal reaches back from the middle of the rear axle.
              parent: {
                part: "backAxle",
                ...UPRIGHT,
                offset: { z: { operator: "*", left: -1, right: gripRadius } },
              },
              child: { part: "brakeLever", align: { z: "max" } },
            } as const,
          ]),
      {
        parent: {
          part: null,
          offset: {
            y: sum({ dimension: "rearWheelDiameter" } as const, clearance),
          },
        },
        child: { part: "bassinet", align: { y: "min" } },
      },
      ...walls.connections,
    ],
    joints: [
      ...(
        [
          ["frontLeft", 1, 1, frontRadius],
          ["frontRight", -1, 1, frontRadius],
          ["backLeft", 1, -1, rearRadius],
          ["backRight", -1, -1, rearRadius],
        ] as const
      ).map(([wheel, side, end, radius]) => ({
        id: `${wheel}Spin` as const,
        kind: "knob" as const,
        at: {
          part: null,
          offset: {
            x: scaled(side / 2, difference(width, thickness)),
            y: radius,
            z: scaled(end, ahead),
          },
          ...AXLE,
        },
        travel: 360,
        carries: [`${wheel}Wheel`],
        rides: null,
      })),
      ...(brake === undefined
        ? []
        : [
            {
              id: "brake" as const,
              kind: "hinge" as const,
              // Turned about the axle, the pedal's free end goes down.
              at: {
                part: "backAxle",
                axes: "model" as const,
                facing: {
                  out: { x: -1, y: 0, z: 0 },
                  along: { x: 0, y: 0, z: -1 },
                },
              },
              travel: brake.travel,
              carries: ["brakeLever"],
              rides: null,
            },
          ]),
    ],
    sites: [
      ...(brake === undefined
        ? []
        : [
            {
              id: "brakePedal",
              kind: "surface",
              at: {
                part: "brakeLever",
                align: { y: "max" },
              },
              width: brake.pedalWidth,
              depth: brake.pedalLength,
            } as const,
          ]),
      {
        // Beside the middle, where a brake's pedal stands.
        id: "axleStep",
        kind: "surface",
        at: {
          part: "backAxle",
          ...UPRIGHT,
          offset: {
            x: { operator: "*", left: 0.25, right: barLength },
            y: gripRadius,
          },
        },
      },
      {
        id: "handle",
        kind: "bar",
        symmetry: "round",
        at: { part: "bar", ...UPRIGHT },
        grip: "power",
        aperture: grip,
        length: barLength,
      },
      {
        id: "bassinet",
        kind: "surface",
        at: { part: "bassinet", align: { y: "max" } },
        width: { operator: "-", left: across, right: 2 * WALL },
        depth: { operator: "-", left: bed, right: 2 * WALL },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
