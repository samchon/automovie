import type {
  IAutoMovieArcLengthJet,
  IAutoMovieHumanDigitSection,
  IAutoMovieHumanSeamKnot,
} from "@automovie/interface";

import { humanSeamKnotAssemble } from "../../seam/seam-knot/humanSeamKnotAssemble";
import type { IHumanDigitSectionHalf } from "./IHumanDigitSectionHalf";
import { humanDigitSectionHalf } from "./humanDigitSectionHalf";

/**
 * The section's control points in its frame, `[b, n]` per control point,
 * phase `2 pi m / count` from the radial side point toward the palm.
 *
 * @param count Control points, a multiple of 2 with at least four spans per half.
 */
export function humanDigitSectionControls(
  shape: IAutoMovieHumanDigitSection.IShape,
  count: number,
): IAutoMovieHumanDigitSection.ControlsResult {
  if (count % 2 !== 0 || count < 8)
    throw new Error(
      `A digit section needs an even count of at least 8, not ${count}`,
    );
  const w: number = shape.width;
  const kappa: number = shape.side / w;
  const lambda: number = Math.sqrt(w / kappa);
  const palmar: IHumanDigitSectionHalf = humanDigitSectionHalf(
    shape.palmar,
    w,
    lambda,
    shape.palmarApex,
    "palmar",
  );
  const dorsal: IHumanDigitSectionHalf = humanDigitSectionHalf(
    shape.dorsal,
    w,
    lambda,
    shape.dorsalApex,
    "dorsal",
  );
  function guide(
    knot: number,
    point: number[],
    tangent: number[],
    curvature: number[],
  ): IAutoMovieHumanSeamKnot.IGuide {
    return ({
      knot,
      jet: { point, tangent, curvature } satisfies IAutoMovieArcLengthJet,
      speed: lambda,
    });
  }
  const flat: number[] = humanSeamKnotAssemble(
    count,
    [
      guide(0, [w, 0], [0, 1], [-kappa, 0]),
      guide(count / 2, [-w, 0], [0, -1], [kappa, 0]),
    ],
    [
      {
        name: "palmar",
        jet: (t: number): IAutoMovieHumanSeamKnot.Jet => palmar.jet(t, 1),
      },
      {
        name: "dorsal",
        jet: (t: number): IAutoMovieHumanSeamKnot.Jet =>
          dorsal.jet(t - Math.PI, -1),
      },
    ],
  );
  return Array.from(
    { length: count },
    (_: unknown, m: number): [number, number] => [flat[m]!, flat[count + m]!],
  );
}
