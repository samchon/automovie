import type {
  IAutoMovieHumanDigitRing,
  IAutoMovieHumanDigitSection,
  IAutoMovieHumanDigitSector,
  IAutoMovieHumanSeamKnot,
} from "@automovie/interface";

import { humanSeamKnotAssemble } from "../../seam/seam-knot/humanSeamKnotAssemble";
import { humanDigitSectorOf } from "../digit-sector/humanDigitSectorOf";

/**
 * The ring's control points in its plane, phase `2 pi m / count` from the
 * radial side point toward the palm.
 *
 * @param shape The section's shape, mm.
 * @param count Control points, a multiple of 4 with at least 16.
 */
export function humanDigitRingControls(
  shape: IAutoMovieHumanDigitSection.IShape,
  count: number,
): IAutoMovieHumanDigitRing.ControlsResult {
  if (count % 4 !== 0 || count < 16)
    throw new Error(
      `A four-guide section needs a multiple of 4 of at least 16, not ${count}`,
    );

  const w: number = shape.width;
  const side: number = shape.side / w;
  const palmar: number = (shape.palmarApex * shape.palmar) / (w * w);
  const dorsal: number = (shape.dorsalApex * shape.dorsal) / (w * w);
  const lambdaSide: number = Math.sqrt(shape.palmar * shape.dorsal);
  const quarter: number = Math.PI / 2;
  const guides: IAutoMovieHumanDigitSector.IGuide[] = [
    {
      point: [w, 0],
      tangent: [0, 1],
      curvature: [-side, 0],
      speed: lambdaSide,
    },
    {
      point: [0, shape.palmar],
      tangent: [-1, 0],
      curvature: [0, -palmar],
      speed: w,
    },
    {
      point: [-w, 0],
      tangent: [0, -1],
      curvature: [side, 0],
      speed: lambdaSide,
    },
    {
      point: [0, -shape.dorsal],
      tangent: [1, 0],
      curvature: [0, dorsal],
      speed: w,
    },
  ];
  const names: string[] = [
    "palmar-radial",
    "palmar-ulnar",
    "dorsal-ulnar",
    "dorsal-radial",
  ];
  const flat: number[] = humanSeamKnotAssemble(
    count,
    guides.map(
      (
        g: IAutoMovieHumanDigitSector.IGuide,
        j: number,
      ): IAutoMovieHumanSeamKnot.IGuide => ({
        knot: (j * count) / 4,
        jet: { point: g.point, tangent: g.tangent, curvature: g.curvature },
        speed: g.speed,
      }),
    ),
    guides.map(
      (
        g: IAutoMovieHumanDigitSector.IGuide,
        j: number,
      ): IAutoMovieHumanSeamKnot.ISector => ({
        name: names[j]!,
        jet: humanDigitSectorOf(
          g,
          guides[(j + 1) % 4]!,
          quarter,
          j * quarter,
        ),
      }),
    ),
  );
  return Array.from(
    { length: count },
    (_: unknown, m: number): [number, number] => [flat[m]!, flat[count + m]!],
  );
}
