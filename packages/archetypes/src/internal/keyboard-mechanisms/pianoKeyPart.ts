import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import type { IPianoKeySizes } from "./IPianoKeySizes";

type Measure = IObjectPart.Measure;

/**
 * One key of a bank: its `base` is the middle of its lower back edge, `press` lowers it and
 * `face` is where a finger meets it.
 *
 * @param sizes The sizes of the keyboard.
 * @param cut Beside which sides of a white key a black one lies; `null` for a black key.
 */
export function pianoKeyPart(
  sizes: IPianoKeySizes,
  cut: { readonly left: boolean; readonly right: boolean } | null,
): IAutoMoviePartAssembly {
  const { step, gap, dip, white, keyLength, blackLength, blackWidth, blackRise } = sizes;
  const run = (
    width: Measure,
    height: Measure,
    from: Measure,
    to: Measure,
    x: Measure = 0,
  ): IObjectPart.IPiece =>
    boxPiece([width, height, difference<string>(to, from)], {
      matter: "plastic",
      on: "press",
      at: [x, scaled<string>(0.5, height), scaled<string>(0.5, sum<string>(from, to))],
    });
  const face = (
    width: Measure,
    height: Measure,
    from: Measure,
    to: Measure,
    inset?: Measure,
  ): IObjectPart.ISite => ({
    at: [0, height, scaled<string>(0.5, sum<string>(from, to))],
    // Keep the playing point fixed. On a cut key only the nose has full width,
    // so leave the gap at both ends of the patch about that point.
    surface: {
      type: "rectangle",
      width,
      depth: inset === undefined
        ? difference<string>(to, from)
        : difference<string>(difference<string>(to, from), scaled<string>(2, inset)),
    },
    matter: "plastic",
    on: "press",
  });

  const full: Measure = difference<string>(step, gap);
  // Half a black key and its gap go from each side that it cuts.
  const loss: Measure = scaled<string>(0.5, sum<string>(blackWidth, gap));
  const shoulder: Measure = sum<string>(blackLength, gap);
  const tall: Measure = sum<string>(white, blackRise);
  const cutLeft = cut?.left ? loss : 0;
  const cutRight = cut?.right ? loss : 0;
  const shift = scaled<string>(0.5, difference<string>(cutLeft, cutRight));
  return declareObjectPart({
    pieces:
      cut === null
        ? { key: run(blackWidth, tall, 0, blackLength) }
        : !cut.left && !cut.right
          ? { key: run(full, white, 0, keyLength) }
          : {
              key: run(full, white, shoulder, keyLength),
              tail: run(
                difference<string>(full, sum<string>(cutLeft, cutRight)),
                white,
                0,
                shoulder,
                shift,
              ),
            },
    moves: {
      press: { type: "slide", range: [0, dip], turn: OBJECT_TURNS.Y_TO_NEG_Y },
    },
    sites: {
      face:
        cut === null
          ? face(blackWidth, tall, 0, blackLength)
          : face(full, white, blackLength, keyLength, cut.left || cut.right ? gap : undefined),
    },
  });
}
