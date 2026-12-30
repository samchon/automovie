import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** The turn from each arrow to the next, degrees, which leaves no gap in a round bundle. */
const DIVERGENCE: number = 137.5;

/**
 * A quiver on its bottom at the origin, a tube open upward. The arrows stand on the bottom, spread
 * evenly between the walls.
 *
 * @param stated How many arrows it holds.
 */
export function quiverPart(
  size: Readonly<Record<"length" | "diameter" | "wall", Measure>>,
  stated: number,
): IObjectPart {
  const { length, wall } = size;
  const radius: Measure = times(0.5, size.diameter);
  const inner: Measure = less(radius, wall);
  const index = { dimension: "{arrow}" };
  const angle: Measure = times(index, DIVERGENCE);
  // Each arrow takes the middle of an equal area of the bottom and keeps the quiver's axes.
  const share: Measure = {
    function: "sqrt",
    of: MEASURE.over(MEASURE.plus(index, 0.5), { dimension: "{arrow.count}" }),
  };
  const leather = { matter: "leather" } as const;
  const hung = {
    ...leather,
    turn: OBJECT_TURNS.Y_TO_NEG_X,
    surface: { type: "point" },
  } as const;
  return {
    groups: [{
      index: "arrow",
      count: { name: "slots", value: stated, least: 1, reason: "A quiver holds an arrow." },
      each: {
        fixed: { "arrow{arrow.next}": { turns: [{ axis: "y", degrees: times(-1, angle) }] } },
        sites: {
          "slot{arrow.next}": {
            ...leather,
            on: "arrow{arrow.next}",
            at: [times(share, inner), wall, 0],
            turns: [{ axis: "y", degrees: angle }],
            surface: { type: "point" },
          },
        },
      },
    }],
    pieces: {
      tube: turnedPiece(
        [
          { y: 0, radius, bore: inner },
          { y: length, radius, bore: inner },
        ],
        leather,
      ),
      bottom: rodPiece(inner, wall, { ...leather, at: [0, times(0.5, wall), 0] }),
    },
    sites: {
      mount: { at: [0, length, 0], surface: { type: "round", radius: inner } },
      belt: { ...hung, at: [times(-1, radius), length, 0] },
      strap: { ...hung, at: [times(-1, radius), times(0.5, length), 0] },
    },
  };
}
