import { builtCount } from "../authored-measures/builtCount";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

const { less, times, sine, cosine } = MEASURE;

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
  const slots: number = builtCount(stated, 1);
  const { length, wall } = size;
  const radius: Measure = times(0.5, size.diameter);
  const inner: Measure = less(radius, wall);
  const leather = { matter: "leather" } as const;
  const hung = {
    ...leather,
    turn: OBJECT_TURNS.Y_TO_NEG_X,
    surface: { type: "point" },
  } as const;
  return {
    counts: { slots: { count: stated, least: 1, reason: "A quiver holds an arrow." } },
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
      ...Object.fromEntries(
        Array.from({ length: slots }, (_, k): [string, IObjectPart.ISite] => {
          // Every arrow has the same share of the bottom's area.
          const out: Measure = times(Math.sqrt((k + 0.5) / slots), inner);
          const angle: number = k * DIVERGENCE;
          return [
            `slot${k + 1}`,
            {
              ...leather,
              at: [times(out, cosine(angle)), wall, times(out, sine(angle))],
              surface: { type: "point" },
            },
          ];
        }),
      ),
    },
  };
}
