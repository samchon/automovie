import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { sleevePieces } from "./sleevePieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A cartridge box on its bottom at the origin, its back to the wearer at `x = 0` and its length
 * along `Z`.
 *
 * Its flap turns up and outward on its back top edge. The tins' upper parts hold the loose
 * cartridges, two in each row, and at its back lie two loops for a waist belt over two for a
 * shoulder belt.
 *
 * @param open How far the flap opens, degrees.
 * @param stated How many cartridges it holds, in the tins' filling order.
 */
export function cartridgeBoxPart(
  size: Readonly<
    Record<"length" | "thickness" | "depth" | "width" | "wall" | "flapThickness" | "flapOpen", Measure>
  >,
  build: AutoMovieArchetypeHolster.IBoxBuild,
  stated: number,
): IObjectPart {
  const { length, thickness, depth, width, wall, flapThickness } = size;
  const { tins, sheet, loops } = build;
  const leather = { matter: "leather" } as const;
  const tin = { matter: "steel" } as const;
  const middle: Measure = times(0.5, thickness);
  const floor: Measure = less(depth, tins.deep);
  const flap = { ...leather, on: "lid" } as const;

  const ring = plus(loops.gap, times(2, loops.leather));
  const reach = plus(loops.reach, times(2, loops.leather));
  /** The pair of loops through which a belt runs: a waist belt along `Z`, a shoulder belt up. */
  const pair = (name: string, height: number, through: "y" | "z") =>
    Object.assign(
      {},
      ...(["Rear", "Front"] as const).map((end) =>
        sleevePieces(
          `${name}${end}`,
          through,
          {
            at: [times(-0.5, ring), height, times(end === "Front" ? 0.5 : -0.5, loops.apart)],
            size: through === "z" ? [ring, reach, loops.breadth] : [ring, loops.breadth, reach],
          },
          loops.leather,
          leather,
        ),
      ),
    ) as Record<string, IObjectPart.IPiece>;
  const worn = (height: number, across: Measure): IObjectPart.ISite => ({
    ...leather,
    at: [times(-1, loops.leather), height, 0],
    turn: OBJECT_TURNS.Y_TO_NEG_X,
    surface: { type: "rectangle", width: plus(loops.apart, across), depth: loops.breadth },
  });

  return {
    groups: [{
      index: "slot",
      count: { name: "slots", value: stated, least: 1, reason: "Each slot occupies a place in a tin." },
      sections: tins.tins.map(({ start, length: long, rows }, index) => ({
        count: { name: `rows${index}`, value: rows, least: 1, reason: "Cartridges stand in pairs." },
        each: [times(-1, tins.column), tins.column].map((offset): IObjectPart.IGroupBody => ({
          sites: {
            "slot{slot.number}": {
              ...tin,
              at: [
                plus(middle, offset),
                floor,
                plus(start, times(MEASURE.over(plus({ dimension: "{slot.row}" }, 0.5), rows), long)),
              ],
              surface: { type: "point" },
            },
          },
        })),
      })),
    }],
    pieces: {
      ...sleevePieces(
        "wall",
        "y",
        { at: [middle, times(0.5, depth), 0], size: [thickness, depth, length] },
        wall,
        leather,
      ),
      bottom: boxPiece(
        [less(thickness, times(2, wall)), wall, less(length, times(2, wall))],
        { ...leather, at: [middle, times(0.5, wall), 0] },
      ),
      tins: boxPiece([tins.across, sheet, tins.along], {
        ...tin,
        at: [middle, less(floor, times(0.5, sheet)), 0],
      }),
      ...Object.assign(
        {},
        ...tins.tins.map((part, index) =>
          sleevePieces(
            `tin${index + 1}`,
            "y",
            {
              at: [middle, plus(floor, times(0.5, tins.deep)), plus(part.start, times(0.5, part.length))],
              size: [tins.across, tins.deep, part.length],
            },
            sheet,
            tin,
          ),
        ),
      ),
      ...pair("beltLoop", build.belt, "z"),
      ...pair("strapLoop", build.strap, "y"),
      lid: boxPiece([thickness, flapThickness, width], {
        ...flap,
        at: [middle, plus(depth, times(0.5, flapThickness)), 0],
      }),
    },
    moves: {
      lid: {
        type: "hinge",
        at: [0, depth, 0],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        range: [0, size.flapOpen],
      },
    },
    sites: {
      belt: worn(build.belt, loops.breadth),
      strap: worn(build.strap, reach),
      lid: {
        ...flap,
        at: [thickness, plus(depth, times(0.5, flapThickness)), 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "rectangle", width, depth: flapThickness },
      },
    },
  };
}
