import type { IAutoMovieArcLengthJet, IAutoMovieHumanDigitSection, IAutoMovieHumanSeamKnot } from "@automovie/interface";
import { AutoMovieHumanSeamKnot } from "../../../lofting/AutoMovieHumanSeamKnot";

import type { IHalf } from "./IHalf";
import { half } from "./half";

export function controls(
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
  const palmar: IHalf = half(
    shape.palmar,
    w,
    lambda,
    shape.palmarApex,
    "palmar",
  );
  const dorsal: IHalf = half(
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
  const flat: number[] = AutoMovieHumanSeamKnot.assemble(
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
