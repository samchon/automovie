import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { composedTurn } from "../part-templates/composedTurn";
import type { IInstrumentLay } from "./IInstrumentLay";
import { turnAlong } from "./turnAlong";

type Measure = IObjectPart.Measure;

const { plus, less, times, over } = MEASURE;

/**
 * The sites along a string that runs up an instrument, each with `+X` along the string toward its
 * upper end and `+Y` out of the belly.
 *
 * @param lay How the instrument lies.
 * @param from The string's lower end in the instrument's axes, metres.
 * @param to Its upper end, higher along `+Y`.
 * @param radius Its radius, metres.
 */
export function stringRun(
  lay: IInstrumentLay,
  from: IObjectPart.Point,
  to: IObjectPart.Point,
  radius: Measure,
): {
  /** The whole string as a round bar framed at its middle. */
  readonly bar: IObjectPart.ISite;

  /** The point of the string at this place along the instrument. */
  readonly pointAt: (y: Measure) => IObjectPart.ISite;
} {
  const way: IObjectPart.Point = [
    less(to[0], from[0]),
    less(to[1], from[1]),
    less(to[2], from[2]),
  ];
  const along = turnAlong(way);
  const turn: IObjectPart.Turn = lay.turn(
    composedTurn(along.turn, OBJECT_TURNS.UPRIGHT_FACING_POS_Z),
  );
  const place = (y: Measure): IObjectPart.Point => {
    const share: Measure = over(less(y, from[1]), way[1]);
    return lay.at(
      plus(from[0], times(share, way[0])),
      y,
      plus(from[2], times(share, way[2])),
    );
  };
  return {
    bar: {
      at: place(times(0.5, plus(from[1], to[1]))),
      turn,
      surface: { type: "span", length: along.length, radius },
      matter: "steel",
    },
    pointAt: (y) => ({ at: place(y), turn, surface: { type: "point" }, matter: "steel" }),
  };
}
