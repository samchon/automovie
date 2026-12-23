import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { SEATBELT_TONGUE_REFERENCE } from "../seatbelt-tongue/SEATBELT_TONGUE_REFERENCE";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_SHEETS } from "./CAR_SHEETS";
import type { CarAffordance } from "./CarAffordance";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };

/** Middle of the pillars inside the body's side, metres. */
const PILLAR: number = 0.03;

/** A rear reel's middle ahead of the rear wheelhouse, metres. */
const CLEAR: number = 0.04;

/** The guide inside the pillar's middle, metres. */
const INSIDE: number = 0.035;

/** The guide ahead of a pillar's middle, and ahead of a partition's rear. */
const AHEAD = { pillar: 0.035, partition: 0.07 } as const;

/** Height of the guide on a partition above the cabin floor, metres. */
const GUIDE_HEIGHT: number = 0.9;

/** The stowed tongue below the guide, metres. */
const REST: number = 0.2;

/** The reel, narrow enough to stay 20 mm off the door leaf beside it, metres. */
const REEL = [0.044, 0.08, 0.06] as const;

/** The lower anchor plate on the reel's front, metres. */
const LOWER = [0.04, 0.05, 0.008] as const;

/** The buckle's width, depth and height, metres. */
const BUCKLE = { width: 0.035, depth: 0.05, height: 0.07 } as const;

/** Free room round the blade in the mouth and round the button, metres. */
const FIT: number = 0.001;

/** The release button beside the mouth: its place, sizes and travel, metres. */
const BUTTON = {
  x: 0.011,
  width: 0.008,
  height: 0.02,
  depth: 0.03,
  press: 0.002,
} as const;

/** One belt: the side of the car it hangs on and where its buckle stands. */
interface IBelt {
  id: "driver" | "passenger" | "rearLeft" | "rearRight";
  name: string;
  sign: -1 | 1;

  /** The guide's station on the centre line, at the cabin floor's height. */
  station: Bind<IAutoMovieModelAnchor>;

  /** The reel's station there, or absent below the guide. */
  reel?: Bind<IAutoMovieModelAnchor>;

  /** The inner face of the side panel it stands beside, from the centre line. */
  side: Bind<number>;

  /** The pillar that holds the guide, or absent on a partition. */
  pillar?: string;

  /** The place on the seat's cushion that holds the buckle's stalk. */
  stalk: Bind<IAutoMovieModelAnchor>;

  /** The buckle's foot from there. */
  buckle: Bind<IAutoMovieModelAnchor>;
}

/**
 * What holds a belt per seat: a reel on the floor with the lower anchor on it, a
 * guide on the body beside the seat, never on the reclining back, and a buckle
 * on a stalk at the seat's other edge. The tongue is a model of its own that
 * rests below the guide, and the webbing a movement line through both.
 */
export function declareCarBelts(l: ICarLayout): ICarGroup {
  const rows = belts(l).map((belt) => {
    const x = scaled(belt.sign, belt.side);
    const below = shiftCarAnchor(belt.station, {
      x,
      z: belt.pillar === undefined ? AHEAD.partition : AHEAD.pillar,
    });
    return {
      ...belt,
      below,
      floor: belt.reel === undefined ? below : shiftCarAnchor(belt.reel, { x }),
      inward: { x: -belt.sign, y: 0, z: 0 },
    };
  });
  const boxes = declareBoxes<CarDimension>(
    rows.flatMap(({ name, sign, floor, below, pillar }) => [
      {
        id: `belt-reel-${name}`,
        size: REEL,
        on: floor,
        by: { y: "min" as const },
        ...CAR_LOOKS.dark,
      },
      {
        id: `belt-guide-${name}`,
        size: [0.02, 0.05, 0.06] as const,
        on:
          pillar === undefined
            ? shiftCarAnchor(below, { y: GUIDE_HEIGHT })
            : {
                part: pillar,
                align: { y: "center" as const },
                axes: "model" as const,
                offset: { x: -sign * INSIDE, z: AHEAD.pillar },
              },
        ...CAR_LOOKS.dark,
      },
      {
        id: `belt-anchor-${name}`,
        size: LOWER,
        on: {
          part: `belt-reel-${name}`,
          align: { y: "min" as const, z: "max" as const },
        },
        by: { y: "min" as const, z: "min" as const },
        ...CAR_LOOKS.metal,
      },
      {
        id: `belt-button-${name}`,
        size: [BUTTON.width, BUTTON.height, BUTTON.depth] as const,
        on: {
          part: `belt-buckle-${name}`,
          align: { z: "max" as const },
          axes: "model" as const,
          offset: { x: BUTTON.x, y: BUTTON.press },
          facing: { out: UP, along: { x: 1, y: 0, z: 0 } },
        },
        by: { y: "max" as const },
        color: "#b3261e",
      },
    ]),
  );
  return {
    parts: [
      ...boxes.parts,
      // Both openings run through, so the blade and the button go in freely.
      ...rows.map(({ name }) => ({
        id: `belt-buckle-${name}`,
        shape: {
          type: "extrusion" as const,
          outer: rectangle(0, BUCKLE.width, BUCKLE.depth),
          holes: [
            rectangle(
              0,
              SEATBELT_TONGUE_REFERENCE.thickness + 2 * FIT,
              SEATBELT_TONGUE_REFERENCE.bladeWidth + 2 * FIT,
            ),
            rectangle(
              BUTTON.x,
              BUTTON.width + 2 * FIT,
              BUTTON.depth + 2 * FIT,
            ),
          ],
          depth: BUCKLE.height,
        },
        ...CAR_LOOKS.dark,
      })),
      ...declareBars<CarDimension>(
        rows.map(({ name, stalk, buckle }) => ({
          id: `belt-stalk-${name}`,
          radius: 0.008,
          from: stalk,
          to: buckle,
          ...CAR_LOOKS.dark,
        })),
      ),
    ],
    connections: [
      ...boxes.connections,
      ...rows.map(({ name, buckle }) => ({
        // Its outline lies flat and its depth stands up.
        parent: { ...buckle, turn: { x: -90 } },
        child: {
          part: `belt-buckle-${name}`,
          align: { z: "min" as const },
        },
      })),
    ],
    joints: rows.map(({ id, name }) => ({
      id: `${id}SeatbeltRelease` as const,
      kind: "button" as const,
      at: { part: `belt-button-${name}`, align: { y: "max" as const } },
      carries: [`belt-button-${name}`],
      rides: null,
      travel: BUTTON.press,
    })),
    sites: rows.flatMap(
      ({
        id,
        name,
        sign,
        inward,
      }): Bind<IAutoMovieModelSite<CarAffordance>>[] => [
        {
          id: `${id}SeatbeltAnchor`,
          kind: "hook",
          at: {
            part: `belt-guide-${name}`,
            align: { x: sign > 0 ? "min" : "max" },
            facing: { out: inward, along: UP },
          },
        },
        {
          id: `${id}SeatbeltTongue`,
          kind: "socket",
          at: {
            part: `belt-guide-${name}`,
            axes: "model",
            offset: { y: -REST },
            facing: { out: inward, along: UP },
          },
        },
        {
          id: `${id}SeatbeltLowerAnchor`,
          kind: "hook",
          at: {
            part: `belt-anchor-${name}`,
            align: { y: "max" },
            facing: { out: inward, along: UP },
          },
        },
        {
          id: `${id}SeatbeltBuckle`,
          kind: "socket",
          at: {
            part: `belt-buckle-${name}`,
            align: { z: "max" },
            axes: "model",
            facing: { out: UP, along: { x: 1, y: 0, z: 0 } },
          },
        },
      ],
    ),
  };
}

/** A rectangle across the buckle, its middle `x` off the mouth's, metres. */
function rectangle(
  x: number,
  width: number,
  depth: number,
): { x: number; y: number }[] {
  return [
    { x: x - width / 2, y: -depth / 2 },
    { x: x + width / 2, y: -depth / 2 },
    { x: x + width / 2, y: depth / 2 },
    { x: x - width / 2, y: depth / 2 },
  ];
}

/** The front pair and, except in a van, the bench's outer two places. */
function belts(l: ICarLayout): IBelt[] {
  const { at } = l;
  const van: boolean = l.kind === "van";
  // A bar's middle inside the body, and the reel's inside the bed's walls.
  const side: Bind<number> = difference(l.half, PILLAR + INSIDE);
  const front = (
    [
      { id: "driver", sign: l.side },
      { id: "passenger", sign: l.side > 0 ? -1 : 1 },
    ] as const
  ).map(({ id, sign }): IBelt => {
    const inner = {
      part: `cushion-${id}`,
      align: { x: sign > 0 ? "min" : "max", y: "center", z: "min" },
      offset: { z: 0.12 },
    } as const;
    return {
      id,
      name: id,
      sign,
      station: at.pillar,
      side,
      ...(van ? {} : { pillar: `pillar-mid-${id}` }),
      stalk: inner,
      // Beside the cushion's inner edge, clear of the console.
      buckle: {
        ...inner,
        align: { ...inner.align, y: "max" },
        offset: { ...inner.offset, x: -sign * 0.0225, y: -0.02 },
      },
    };
  });
  if (van) return front;
  const rear = (
    [
      { id: "rearLeft", name: "rear-left", sign: 1, pillar: "pillar-rear-left" },
      {
        id: "rearRight",
        name: "rear-right",
        sign: -1,
        pillar: "pillar-rear-right",
      },
    ] as const
  ).map(({ id, name, sign, pillar }): IBelt => {
    const crease = {
      part: "cushion-rear",
      align: { x: "center", y: "max", z: "min" },
      offset: { x: sign * 0.15, z: 0.06 },
    } as const;
    return {
      id,
      name,
      sign,
      station: at.back,
      // The wheelhouse fills the floor under the guide.
      reel: {
        part: null,
        offset: {
          y: l.floor,
          z: sum(l.arch.rear, sum(l.arch.radius, CAR_SHEETS.liner + CLEAR)),
        },
      },
      // A pickup's cab back stands where a sedan has its rear pillars, between
      // the bed's walls.
      ...(l.kind === "pickup"
        ? { side: difference(scaled(0.5, l.d.bedWidth), PILLAR) }
        : { side, pillar }),
      stalk: { ...crease, offset: { ...crease.offset, y: -0.03 } },
      buckle: { ...crease, offset: { ...crease.offset, y: 0.01 } },
    };
  });
  return [...front, ...rear];
}
