import { difference } from "../authored-measures/difference";
import type { IObjectPart } from "./IObjectPart";
import { OBJECT_TURNS } from "./OBJECT_TURNS";

type Measure = IObjectPart.Measure;

/**
 * The axis of a long thing that lies along `+Z` on its round butt and rises to its thicker head,
 * as a brush or a whisk does on a table.
 *
 * @param butt Radius of the butt, whose end is at the origin, metres.
 * @param contact The spot on the head in the frame of the butt's centre.
 * @param height Its resting height, metres. Zero for an edge, the radius for a round end's centre.
 */
export function risingAxis(butt: Measure, contact: IObjectPart.Point, height: Measure = 0): {
  readonly fixed: Readonly<Record<"axis", IObjectPart.IPlaced>>;
  readonly place: (along: Measure, up?: Measure) => IObjectPart.IPlaced;
} {
  return {
    fixed: {
      axis: {
        at: [0, butt, butt],
        turns: [{
          axis: "x",
          until: {
            point: contact,
            plane: { xyz: [0, difference<string>(height, butt), 0], xyzw: OBJECT_TURNS.IDENTITY },
          },
        }],
      },
    },
    place: (along, up = 0) => ({
      on: "axis",
      at: [0, up, difference<string>(along, butt)],
    }),
  };
}
