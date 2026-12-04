import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyApertures, IAutoMovieHumanEyeSeat, IAutoMovieHumanEyelid, IAutoMovieHumanLoftAperture } from "@automovie/interface";
import { AutoMovieHumanLoftAperture } from "../../../lofting/AutoMovieHumanLoftAperture";
import { AutoMovieHumanEyelid } from "../../../generation/AutoMovieHumanEyelid";

export function prepare(
  apertures: readonly IAutoMovieHumanLoftAperture[],
  eyes: readonly IAutoMovieHumanEyeSeat[],
): IAutoMovieHumanBodyApertures.IPrepared[] {
  return apertures.map(
    (
      aperture: IAutoMovieHumanLoftAperture,
    ): IAutoMovieHumanBodyApertures.IPrepared => {
      const margin: AutoMovieVector3Tuple[] =
        AutoMovieHumanLoftAperture.polyline(aperture);

      // A globe belongs to the opening whose margin centre lies within its
      // radius plus a margin of half that again.
      const centre: number[] = [0, 1, 2].map(
        (axis: number): number =>
          margin.reduce(
            (sum: number, p: AutoMovieVector3Tuple): number => sum + p[axis]!,
            0,
          ) / margin.length,
      );
      let globe: IAutoMovieHumanEyeSeat | null = null;
      let best: number = Infinity;
      for (const eye of eyes) {
        const d: number = Math.hypot(
          eye.centre[0] - centre[0]!,
          eye.centre[1] - centre[1]!,
          eye.centre[2] - centre[2]!,
        );
        if (d < 1.5 * eye.radius && d < best) {
          best = d;
          globe = eye;
        }
      }
      if (globe === null)
        return {
          aperture,
          outline: AutoMovieHumanLoftAperture.outline(aperture, margin),
          lid: null,
          edge: margin,
        };

      // An eye is cut out to the lid band's outer edge.
      const lid: IAutoMovieHumanEyelid.ILid = AutoMovieHumanEyelid.create(
        aperture,
        globe,
      );
      const edge: AutoMovieVector3Tuple[] = lid.samples.map(
        (s: IAutoMovieHumanEyelid.ISample): AutoMovieVector3Tuple =>
          AutoMovieHumanEyelid.add(
            s.contact,
            AutoMovieHumanEyelid.scale(
              s.outward,
              AutoMovieHumanEyelid.rule.band,
            ),
          ),
      );
      return {
        aperture,
        outline: AutoMovieHumanLoftAperture.outline(aperture, edge),
        lid,
        edge,
      };
    },
  );
}
