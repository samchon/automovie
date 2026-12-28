import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "./IObjectPart";
import { OBJECT_TURNS } from "./OBJECT_TURNS";
import { composedTurn } from "./composedTurn";
import { product } from "./product";
import { tilted } from "./tilted";

type Measure = IObjectPart.Measure;

/**
 * The axis of a long thing that lies along `+Z` on its round butt and rises to its thicker head,
 * as a brush or a whisk does on a table.
 *
 * @param butt Radius of the butt, whose end is at the origin, metres.
 * @param rise The angle of the axis over the ground, degrees.
 */
export function risingAxis(butt: Measure, rise: Measure): {
  /** A place by its way from the end of the butt along the axis and up from it, metres. */
  readonly place: (along: Measure, up?: Measure) => IObjectPart.Point;

  /** Turns the object's `+Z` along the axis. */
  readonly turn: IObjectPart.Turn;

  /** Turns `+Y` along the axis, and `+Z` to the side toward the ground. */
  readonly rod: IObjectPart.Turn;
} {
  const sine: Measure = { function: "sin", of: rise };
  const cosine: Measure = { function: "cos", of: rise };
  const turn: IObjectPart.Turn = tilted("x", scaled<string>(-1, rise));
  return {
    place: (along, up = 0) => {
      const way: Measure = difference<string>(along, butt);
      return [
        0,
        sum<string>(butt, sum<string>(product<string>(way, sine), product<string>(up, cosine))),
        sum<string>(
          butt,
          difference<string>(product<string>(way, cosine), product<string>(up, sine)),
        ),
      ];
    },
    turn,
    rod: composedTurn(turn, OBJECT_TURNS.Y_TO_POS_Z),
  };
}
