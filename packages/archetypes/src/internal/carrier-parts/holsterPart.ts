import type { AutoMovieArchetypeHolster } from "../../models/weapons/AutoMovieArchetypeHolster";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { sleevePieces } from "./sleevePieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A belt holster, the middle of its loop at the origin and its open pouch before it toward `+X`.
 *
 * The mouth lies below the ride's height by what stands out of it of the pistol, and a hanger
 * carries the pouch from the loop down. A strap closes over the pistol on a tab at the wearer's
 * side and swings outward from the pouch's front.
 *
 * @param strap Its retention strap, if it has one.
 */
export function holsterPart(
  size: Readonly<
    Record<
      | "ride"
      | "exposed"
      | "depth"
      | "width"
      | "thickness"
      | "wall"
      | "loopThickness"
      | "loopHeight"
      | "loopWidth",
      Measure
    >
  >,
  strap: AutoMovieArchetypeHolster.IStrap | undefined,
): IObjectPart {
  const { depth, width, thickness, wall, exposed, loopThickness, loopHeight, loopWidth } = size;
  const leather = { matter: "leather" } as const;
  const mouth: Measure = less(size.ride, exposed);
  const side: Measure = times(0.5, loopThickness);
  const middle: Measure = plus(side, times(0.5, thickness));
  const hang: Measure = less(less(depth, mouth), times(0.5, loopHeight));
  const object = {
    pieces: {
      loop: boxPiece([loopThickness, loopHeight, loopWidth], leather),
      hanger: boxPiece([loopThickness, hang, loopWidth], {
        ...leather,
        at: [0, times(-0.5, plus(loopHeight, hang)), 0],
      }),
      ...sleevePieces(
        "wall",
        "y",
        {
          at: [middle, less(mouth, times(0.5, depth)), 0],
          size: [thickness, depth, width],
        },
        wall,
        leather,
      ),
    },
    sites: {
      mount: {
        at: [middle, mouth, 0],
        surface: {
          type: "rectangle",
          width: less(thickness, times(2, wall)),
          depth: less(width, times(2, wall)),
        },
      },
      belt: {
        ...leather,
        turn: OBJECT_TURNS.Y_TO_NEG_X,
        surface: { type: "rectangle", width: loopWidth, depth: loopHeight },
      },
    },
  } satisfies IObjectPart;
  if (strap === undefined) return object;

  const swung = { ...leather, on: "snap" } as const;
  const front: Measure = plus(side, thickness);
  const rise: Measure = times(strap.rise, exposed);
  const under: Measure = less(rise, strap.leather);
  return {
    pieces: {
      ...object.pieces,
      strapTab: boxPiece([strap.leather, under, strap.breadth], {
        ...leather,
        at: [plus(side, times(0.5, strap.leather)), plus(mouth, times(0.5, under)), 0],
      }),
      strapTop: boxPiece([plus(thickness, strap.leather), strap.leather, strap.breadth], {
        ...swung,
        at: [plus(middle, times(0.5, strap.leather)), less(plus(mouth, rise), times(0.5, strap.leather)), 0],
      }),
      strapFront: boxPiece([strap.leather, plus(under, strap.lap), strap.breadth], {
        ...swung,
        at: [
          plus(front, times(0.5, strap.leather)),
          plus(mouth, times(0.5, less(under, strap.lap))),
          0,
        ],
      }),
    },
    moves: {
      snap: {
        type: "hinge",
        at: [plus(front, strap.leather), less(mouth, strap.lap), 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        range: [0, strap.open],
      },
    },
    sites: {
      ...object.sites,
      snap: {
        ...swung,
        at: [plus(middle, times(0.5, strap.leather)), plus(mouth, rise), 0],
        surface: {
          type: "rectangle",
          width: plus(thickness, strap.leather),
          depth: strap.breadth,
        },
      },
    },
  };
}
