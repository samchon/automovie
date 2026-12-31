import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { SEATBELT_TONGUE_REFERENCE } from "../seatbelt-tongue/SEATBELT_TONGUE_REFERENCE";
import { declareBars } from "../vehicle-structures/declareBars";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { CarAffordance } from "./CarAffordance";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { shiftCarAnchor } from "./shiftCarAnchor";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

const UP = { x: 0, y: 1, z: 0 };

/**
 * What holds a belt per seat: a reel on the floor with the lower anchor on it, a
 * guide on the body beside the seat, never on the reclining back, and a buckle
 * on a stalk at the seat's other edge. The tongue is a model of its own that rests below
 * the guide, and the webbing a cord of the staging that runs through both.
 */
export function declareCarBelts(l: ICarLayout): ICarGroup {
  const held = l.build.belt;
  const rows = belts(l).map((belt) => {
    const x = scaled(belt.sign, belt.side);
    const below = shiftCarAnchor(belt.station, {
      x,
      z: belt.pillar === undefined ? held.aheadPartition : held.aheadPillar,
    });
    return {
      ...belt,
      below,
      floor: belt.reel === undefined ? below : shiftCarAnchor(belt.reel, { x }),
      inward: { x: scaled<never>(-1, belt.sign), y: 0, z: 0 },
    };
  });
  const boxes = declareBoxes<CarDimension>(
    rows.flatMap(({ name, sign, floor, below, pillar }) => [
      {
        id: `belt-reel-${name}`,
        size: held.reel,
        on: floor,
        by: { y: "min" as const },
        ...l.looks.dark,
      },
      {
        id: `belt-guide-${name}`,
        size: held.guide,
        on:
          pillar === undefined
            ? shiftCarAnchor(below, { y: held.guideHeight })
            : {
                part: pillar,
                align: { y: "center" as const },
                axes: "model" as const,
                offset: { x: scaled<never>(-sign, held.inside), z: held.aheadPillar },
              },
        ...l.looks.dark,
      },
      {
        id: `belt-anchor-${name}`,
        size: held.lower,
        on: {
          part: `belt-reel-${name}`,
          align: { y: "min" as const, z: "max" as const },
        },
        by: { y: "min" as const, z: "min" as const },
        ...l.looks.metal,
      },
      {
        id: `belt-button-${name}`,
        size: [held.button.width, held.button.height, held.button.depth] as const,
        on: {
          part: `belt-buckle-${name}`,
          align: { z: "max" as const },
          axes: "model" as const,
          offset: { x: held.button.x, y: held.button.press },
          facing: { out: UP, along: { x: 1, y: 0, z: 0 } },
        },
        by: { y: "max" as const },
        ...l.looks.buckle,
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
          outer: rectangle(0, held.buckle.width, held.buckle.depth),
          holes: [
            rectangle(
              0,
              sum<never>(SEATBELT_TONGUE_REFERENCE.thickness, scaled<never>(2, held.fit)),
              sum<never>(SEATBELT_TONGUE_REFERENCE.bladeWidth, scaled<never>(2, held.fit)),
            ),
            rectangle(
              held.button.x,
              sum<never>(held.button.width, scaled<never>(2, held.fit)),
              sum<never>(held.button.depth, scaled<never>(2, held.fit)),
            ),
          ],
          depth: held.buckle.height,
        },
        ...l.looks.dark,
      })),
      ...declareBars<CarDimension>(
        rows.map(({ name, stalk, buckle }) => ({
          id: `belt-stalk-${name}`,
          radius: held.stalk,
          from: stalk,
          to: buckle,
          ...l.looks.dark,
        })),
      ),
    ],
    fits: [
      ...(
        ["driver", "passenger"] as const
      ).map((id) => ({
        parts: [`belt-stalk-${id}`, `cushion-${id}`],
        depth: held.stalk,
      })),
      ...(l.body.rows === 2
        ? [
            {
              parts: ["belt-stalk-rear-left", "belt-stalk-rear-right", "cushion-rear"],
              depth: larger(held.rear.sunk, held.stalk),
            },
          ]
        : []),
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
      kind: "slider" as const,
      axis: PRESSED,
      label: "button",
      at: { part: `belt-button-${name}`, align: { y: "max" as const } },
      carries: [`belt-button-${name}`],
      rides: null,
      travel: held.button.press,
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
          at: {
            part: `belt-guide-${name}`,
            align: { x: sign > 0 ? "min" : "max" },
            facing: { out: inward, along: UP },
          },
        },
        {
          id: `${id}SeatbeltTongue`,
          at: {
            part: `belt-guide-${name}`,
            axes: "model",
            offset: { y: scaled<never>(-1, held.rest) },
            facing: { out: inward, along: UP },
          },
        },
        {
          id: `${id}SeatbeltLowerAnchor`,
          at: {
            part: `belt-anchor-${name}`,
            align: { y: "max" },
            facing: { out: inward, along: UP },
          },
        },
        {
          id: `${id}SeatbeltBuckle`,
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

/** A rectangle across the buckle, its middle `x` off the mouth's, metres. */
function rectangle(
  x: IAutoMovieModelDeclaration.IExpression<never>,
  width: IAutoMovieModelDeclaration.IExpression<never>,
  depth: IAutoMovieModelDeclaration.IExpression<never>,
): { x: IAutoMovieModelDeclaration.IExpression<never>; y: IAutoMovieModelDeclaration.IExpression<never> }[] {
  return [
    { x: difference<never>(x, scaled<never>(0.5, width)), y: scaled<never>(0.5, scaled<never>(-1, depth)) },
    { x: sum<never>(x, scaled<never>(0.5, width)), y: scaled<never>(0.5, scaled<never>(-1, depth)) },
    { x: sum<never>(x, scaled<never>(0.5, width)), y: scaled<never>(0.5, depth) },
    { x: difference<never>(x, scaled<never>(0.5, width)), y: scaled<never>(0.5, depth) },
  ];
}

/** The front pair and, beside a second row, the bench's outer two places. */
function belts(l: ICarLayout): IBelt[] {
  const { at } = l;
  const held = l.build.belt;
  const { inset } = l.build.pillar;
  const { rows, rear: behind, parted } = l.body;
  // A bar's middle inside the body, and the reel's inside the bed's walls.
  const side: Bind<number> = difference(l.half, sum<never>(inset, held.inside));
  const front = (
    [
      { id: "driver", sign: l.side },
      { id: "passenger", sign: l.side > 0 ? -1 : 1 },
    ] as const
  ).map(({ id, sign }): IBelt => {
    const inner = {
      part: `cushion-${id}`,
      align: { x: sign > 0 ? "min" : "max", y: "center", z: "min" },
      offset: { z: held.front.ahead },
    } as const;
    return {
      id,
      name: id,
      sign,
      station: at.pillar,
      side,
      ...(rows === 2
        ? { pillar: `pillar-mid-${id}` }
        : parted
          ? {}
          : { pillar: `pillar-rear-${sign > 0 ? "left" : "right"}` }),
      stalk: inner,
      // Beside the cushion's inner edge, clear of the console.
      buckle: {
        ...inner,
        align: { ...inner.align, y: "max" },
        offset: { ...inner.offset, x: scaled<never>(-sign, held.front.beside), y: scaled<never>(-1, held.front.below) },
      },
    };
  });
  if (rows === 1) return front;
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
      offset: { x: scaled<never>(sign, held.rear.apart), z: held.rear.ahead },
    } as const;
    return {
      id,
      name,
      sign,
      station: at.cab,
      // Over the wheels the wheelhouse fills the floor under the guide.
      ...(l.body.passes
        ? {
            reel: {
              part: null,
              offset: {
                y: l.floor,
                z: sum(l.arch.rear, sum(l.arch.radius, sum<never>(l.build.sheet.liner, held.clear))),
              },
            },
          }
        : {}),
      // A cab's back before a bed stands between the bed's walls.
      side: behind === "bed" ? difference(scaled(0.5, l.d.bedWidth), inset) : side,
      ...(parted ? {} : { pillar }),
      stalk: { ...crease, offset: { ...crease.offset, y: scaled<never>(-1, held.rear.sunk) } },
      buckle: { ...crease, offset: { ...crease.offset, y: held.rear.above } },
    };
  });
  return [...front, ...rear];
}
