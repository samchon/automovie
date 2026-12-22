import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import { CAR_LOOKS } from "./CAR_LOOKS";
import type { CarAffordance } from "./CarAffordance";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };

/** Middle of the pillars inside the body's side, metres. */
const PILLAR: number = 0.03;

/** The webbing inside the pillar's middle, metres. */
const INSIDE: number = 0.035;

/** The webbing ahead of a pillar's middle, and ahead of a partition's rear. */
const AHEAD = { pillar: 0.035, partition: 0.07 } as const;

/** Height of the guide on a partition above the cabin floor, metres. */
const GUIDE_HEIGHT: number = 0.9;

/** The webbing's thickness and width, metres. */
const WEBBING = { width: 0.002, depth: 0.046 } as const;

/** Share of the hanging webbing, from its reel up, at which the tongue rests. */
const TONGUE: number = 0.55;

/** The tongue's thickness, length and width, metres. */
const PLATE = [0.015, 0.06, 0.045] as const;

/** The buckle's width, height and depth, metres. */
const BUCKLE = [0.035, 0.07, 0.05] as const;

/** One belt: the side of the car it hangs on and where its buckle stands. */
interface IBelt {
  id: "driver" | "passenger" | "rearLeft" | "rearRight";
  name: string;
  sign: -1 | 1;

  /** The station on the cabin floor below the webbing, on the centre line. */
  station: Bind<IAutoMovieModelAnchor>;

  /** The pillar that holds the guide, or absent on a partition. */
  pillar?: string;

  /** The place on the seat's cushion that holds the buckle's stalk. */
  stalk: Bind<IAutoMovieModelAnchor>;

  /** The buckle's foot from there. */
  buckle: Bind<IAutoMovieModelAnchor>;
}

/**
 * A belt per seat, stowed: its webbing runs from a reel on the floor up to a
 * guide on the body beside the seat, never on the reclining back. The tongue
 * hangs on the webbing, and the buckle stands on a stalk at the seat's other
 * edge.
 */
export function declareCarBelts(l: ICarLayout): ICarGroup {
  const x: Bind<number> = difference(l.half, PILLAR + INSIDE);
  const rows = belts(l).map((belt) => ({
    ...belt,
    floor: shiftCarAnchor(belt.station, {
      x: scaled(belt.sign, x),
      z: belt.pillar === undefined ? AHEAD.partition : AHEAD.pillar,
    }),
    inward: { x: -belt.sign, y: 0, z: 0 },
  }));
  const boxes = declareBoxes<CarDimension>(
    rows.flatMap(({ name, sign, floor, pillar, buckle }) => [
      {
        id: `belt-reel-${name}`,
        size: [0.05, 0.08, 0.06] as const,
        on: floor,
        by: { y: "min" as const },
        ...CAR_LOOKS.dark,
      },
      {
        id: `belt-guide-${name}`,
        size: [0.02, 0.05, 0.06] as const,
        on:
          pillar === undefined
            ? shiftCarAnchor(floor, { y: GUIDE_HEIGHT })
            : {
                part: pillar,
                align: { y: "center" as const },
                axes: "model" as const,
                offset: { x: -sign * INSIDE, z: AHEAD.pillar },
              },
        ...CAR_LOOKS.dark,
      },
      {
        id: `belt-tongue-${name}`,
        size: PLATE,
        on: {
          part: `belt-webbing-${name}`,
          align: { y: { share: TONGUE } },
          axes: "model" as const,
        },
        ...CAR_LOOKS.metal,
      },
      {
        id: `belt-buckle-${name}`,
        size: BUCKLE,
        on: buckle,
        by: { y: "min" as const },
        ...CAR_LOOKS.dark,
      },
    ]),
  );
  return {
    parts: [
      ...boxes.parts,
      ...rows.map(({ name }) => ({
        id: `belt-webbing-${name}`,
        shape: {
          type: "strut" as const,
          section: WEBBING,
          from: { part: `belt-reel-${name}`, align: { y: "max" as const } },
          to: { part: `belt-guide-${name}` },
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
    connections: boxes.connections,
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
          kind: "handle",
          symmetry: "none",
          at: {
            part: `belt-tongue-${name}`,
            facing: { out: inward, along: UP },
          },
          grip: "precision",
          aperture: PLATE[0],
          length: PLATE[1],
        },
        {
          id: `${id}SeatbeltBuckle`,
          kind: "socket",
          at: { part: `belt-buckle-${name}`, align: { y: "max" } },
        },
      ],
    ),
  };
}

/** The front pair and, except in a van, the bench's outer two places. */
function belts(l: ICarLayout): IBelt[] {
  const { at } = l;
  const van: boolean = l.kind === "van";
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
      // A pickup's cab back stands where a sedan has its rear pillars.
      ...(l.kind === "pickup" ? {} : { pillar }),
      stalk: { ...crease, offset: { ...crease.offset, y: -0.03 } },
      buckle: { ...crease, offset: { ...crease.offset, y: 0.01 } },
    };
  });
  return [...front, ...rear];
}
