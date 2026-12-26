import type { IAutoMovieModelEllipticArc, IAutoMovieModelDeclaration } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { outlineForm } from "../detail-forms/outlineForm";

/**
 * The face of a cast wheel across local X, as wide as its cell is high: a hub and a rim with
 * equal spokes between their openings. A design choice.
 */
export function wheelFace(spokes: number): IDetailForm.Dress {
  const pitch: number = 360 / spokes;
  return <D extends string>({ size }: IDetailForm.ICell<D>): IDetailForm.Form<D> => {
    const arc = (share: number, from: number, to: number): IAutoMovieModelDeclaration.IBind<IAutoMovieModelEllipticArc, D> => ({
      center: { x: 0, y: 0 },
      radii: { x: scaled(0.5 * share, size.y), y: scaled(0.5 * share, size.y) },
      from,
      to,
    });
    return {
      type: "group",
      bodies: [
        {
          form: outlineForm<D>(
            [arc(1, 0, 360)],
            size.x,
            [[0, 0.98], [0.3, 1], [0.7, 1], [1, 0.98]],
            Array.from({ length: spokes }, (_, order) => [
              arc(0.88, (order + 0.14) * pitch, (order + 0.86) * pitch),
              arc(0.34, (order + 0.7) * pitch, (order + 0.3) * pitch),
            ]),
          ),
          turn: { y: 90 },
        },
      ],
    };
  };
}
