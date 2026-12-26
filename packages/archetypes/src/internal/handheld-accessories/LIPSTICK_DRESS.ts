import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { ringForm } from "../detail-forms/ringForm";
import { turnedForm } from "../detail-forms/turnedForm";

/** The cut at the bullet's end leans by the angle of a 3, 4, 5 triangle. */
const CUT = { cosine: 0.8, tangent: 0.75 } as const;

/** A round section in Z and X. */
const round = <D extends string>(along: IDetailForm.Length<D>, across: IDetailForm.Length<D>) => ({
  type: "superellipse" as const,
  right: along,
  left: along,
  up: across,
  down: across,
  exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
});

/** What a lipstick shows: the turning ring, the case with its lip, the cap and the slanted bullet. */
export const LIPSTICK_DRESS: readonly IDetailForm.Row[] = [
  [/^base$/, turnedForm([[0.86, 0], [0.96, 0, 0.04], [1, 0, 0.12], [1, 1, -0.1], [0.95, 1, -0.06], [0.95, 1]])],
  [/^case$/, ringForm([[0.6, 0], [1, 0, 0.3], [1, 1, -0.3], [0.7, 1], [0.2, 1], [0, 1, -0.2], [0, 0]])],
  [/^cap$/, ringForm([[0.7, 0], [1, 0, 0.3], [1, 1], [0, 1], [0, 0]])],
  [/^capEnd$/, turnedForm([[1, 0], [1, 1, -0.24], [0.93, 1, -0.07], [0.76, 1]])],
  // The highest place of the slanted face is the bullet's end.
  [/^bullet$/, <D extends string>({ size: { x, y } }: IDetailForm.ICell<D>) => {
    const radius = scaled(0.5, x);
    return Sketch.sweep<D>({
      correspondence: "parameter",
      spine: {
        points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: difference(y, scaled(CUT.tangent, radius)), z: 0 }],
        normal: { x: 0, y: 0, z: 1 },
      },
      stations: [
        { at: 0, section: round<D>(radius, radius) },
        {
          at: 1,
          section: round<D>(scaled(1 / CUT.cosine, radius), radius),
          // The section's axes Z, X and Y, leaning about X.
          rotation: { x: -0.316227766, y: -0.316227766, z: -0.632455532, w: 0.632455532 },
        },
      ],
    });
  }],
];
