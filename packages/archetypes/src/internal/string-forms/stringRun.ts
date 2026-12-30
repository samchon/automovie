import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import type { IInstrumentLay } from "./IInstrumentLay";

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
  const [x, y, z] = way;
  const facing = {
    along: lay.vector(x, y, z),
    out: lay.vector(0, times(-1, z), y),
  };
  const length = MEASURE.root(plus(times(x, x), times(y, y), times(z, z)));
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
      facing,
      surface: { type: "span", length, radius },
      matter: "steel",
    },
    pointAt: (y) => ({ at: place(y), facing, surface: { type: "point" }, matter: "steel" }),
  };
}
