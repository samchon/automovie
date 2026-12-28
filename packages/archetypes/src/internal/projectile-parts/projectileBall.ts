import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * A ball that rests on the origin, with a fuze on its top where it has one.
 *
 * @param name The name of its piece.
 * @param diameter Its diameter, metres.
 * @param fuze The fuze's radius and the length of ball and fuze together, metres.
 * @param more Its matter and density.
 */
export function projectileBall(
  name: string,
  diameter: Measure,
  fuze: { readonly radius: Measure; readonly length: Measure } | undefined,
  more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">,
): Required<Pick<IObjectPart, "pieces" | "sites">> {
  const radius: Measure = times(0.5, diameter);
  const middle: IObjectPart.Point = [0, radius, 0];
  return {
    pieces: {
      [name]: ballPiece(radius, { ...more, at: middle }),
      ...(fuze !== undefined
        ? {
            fuze: rodPiece(fuze.radius, less(fuze.length, diameter), {
              ...more,
              at: [0, times(0.5, plus(fuze.length, diameter)), 0],
            }),
          }
        : {}),
    },
    sites: {
      // Any side of a ball fits the palm as well.
      body: {
        ...bodyGrip(middle, "y-x", diameter, radius, { matter: more.matter }),
        holds: { turnX: { type: "open" } },
      },
    },
  };
}
