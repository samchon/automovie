import { AutoMovieEnginePolarSector } from "@automovie/engine";
import type { IAutoMovieArcLengthJet, IAutoMoviePolarSector } from "@automovie/interface";
import { AutoMovieHumanSeam } from "../../../lofting/AutoMovieHumanSeam";

export function publish(
  guide: IAutoMoviePolarSector.IGuide,
  scale: number = 1,
): IAutoMovieArcLengthJet {
  const [p, d1, d2] = AutoMovieEnginePolarSector.point(
    [scale * guide.value, scale * guide.slope, scale * guide.curvature],
    guide.angle,
  );
  return AutoMovieHumanSeam.publish(p, d1, d2);
}
