import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import type { InstrumentDimension } from "./InstrumentDimension";

/**
 * The guitar's sizes that follow from its scale, nut and saddle.
 *
 * The neck reaches from the nut to the fret at the joint, and the board one fret space past
 * the last fret. The board's edges run at an even distance from the outer strings. The
 * fingertip stops use octave spacing, as librosa spaces the frequencies of its constant-Q
 * transform.
 *
 * @reference [librosa](https://github.com/librosa/librosa): the octave spacing of its
 * constant-Q transform
 * @param build The frets and the strings' span at the nut.
 * @returns The laws of the guitar's option.
 */
export function guitarLaws({
  joint,
  frets,
  strings,
}: Pick<AutoMovieArchetypeGuitar.IBuild, "joint" | "frets" | "strings">): NonNullable<
  IAutoMovieModelOption<InstrumentDimension>["laws"]
> {
  return {
    guitarNeckReach: fretted(joint),
    guitarBoardLength: fretted({ operator: "+", left: frets, right: 1 }),
    guitarFirstFret: fretted(1),
    guitarFingerboardLength: {
      operator: "-",
      left: { dimension: "scale" },
      right: { dimension: "guitarNeckReach" },
    },
    guitarFingerboardMidWidth: {
      operator: "+",
      left: { dimension: "nut" },
      right: {
        operator: "*",
        left: {
          operator: "/",
          left: { dimension: "guitarNeckReach" },
          right: { dimension: "scale" },
        },
        right: {
          operator: "/",
          left: {
            operator: "-",
            left: { dimension: "saddle" },
            right: {
              operator: "*",
              left: { dimension: "nut" },
              right: strings.span,
            },
          },
          right: 2,
        },
      },
    },
    guitarFretStart: {
      operator: "/",
      left: { dimension: "guitarFirstFret" },
      right: 2,
    },
    guitarFretSpan: {
      operator: "-",
      left: { dimension: "scale" },
      right: { dimension: "guitarFretStart" },
    },
  };
}

/** Distance from the nut to a fret: each octave of twelve frets halves what is left of the string. */
function fretted(
  fret: IAutoMovieModelDeclaration.IExpression<never>,
): IAutoMovieModelDeclaration.IArithmetic<InstrumentDimension> {
  return {
    operator: "*",
    left: { dimension: "scale" },
    right: {
      operator: "-",
      left: 1,
      right: { operator: "^", left: 2, right: { operator: "/", left: fret, right: -12 } },
    },
  };
}
