import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { product } from "../object-parts/product";

type Measure = IObjectPart.Measure;

/** Straight steps from the bottom of a bowl to its rim. */
const STEPS: number = 6;

/**
 * The round hollow bowl of a spoon or a ladle, open toward `+Z`, with its working face.
 *
 * @param middle The height of its middle, whose rim lies in the plane of the handle's axis.
 * @param bowl Its outer radius, its depth and its sheet, metres.
 */
export function cutleryBowl(
  middle: Measure,
  bowl: { readonly radius: Measure; readonly depth: Measure; readonly sheet: Measure },
): Record<"piece", IObjectPart.IPiece> & Record<"face", IObjectPart.ISite> {
  const { radius, depth, sheet } = bowl;
  const inner: Measure = difference<string>(radius, sheet);
  const hollow: Measure = difference<string>(depth, sheet);
  const arc = (across: Measure, down: Measure): { readonly x: Measure; readonly y: Measure }[] =>
    Array.from({ length: STEPS + 1 }, (_, step) => {
      const degrees: number = (90 * step) / STEPS;
      return step === 0
        ? { x: 0, y: scaled<string>(-1, down) }
        : step === STEPS
          ? { x: across, y: 0 }
          : {
              x: MEASURE.times(MEASURE.sine(degrees), across),
              y: MEASURE.times(scaled<string>(-1, MEASURE.cosine(degrees)), down),
            };
    });
  const dome = (across: Measure, down: Measure): Measure =>
    product<string>((2 / 3) * Math.PI, across, across, down);
  return {
    piece: {
      matter: "steel",
      at: [0, middle, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      shape: { type: "ring", profile: [...arc(radius, depth), ...arc(inner, hollow).reverse()] },
      volume: difference<string>(dome(radius, depth), dome(inner, hollow)),
    },
    face: {
      at: [0, middle, 0],
      turn: OBJECT_TURNS.Y_TO_POS_Z,
      surface: { type: "round", radius: inner },
      matter: "steel",
    },
  };
}
