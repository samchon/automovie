import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieSoundLayout,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The unit vector to a loudspeaker: x right, y up, z behind. */
export function speakerDirection(
  speaker: IAutoMovieSoundLayout.ISpeaker,
): IAutoMovieVector3 {
  const azimuth: number = (speaker.azimuthDegrees * Math.PI) / 180;
  const elevation: number = ((speaker.elevationDegrees ?? 0) * Math.PI) / 180;
  return {
    x:
      -AutoMovieGeometryMath.sin(azimuth) *
      AutoMovieGeometryMath.cos(elevation),
    y: AutoMovieGeometryMath.sin(elevation),
    z:
      -AutoMovieGeometryMath.cos(azimuth) *
      AutoMovieGeometryMath.cos(elevation),
  };
}
