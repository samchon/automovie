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
  const cosElevation: number = AutoMovieGeometryMath.cos(elevation);
  return {
    x: -AutoMovieGeometryMath.sin(azimuth) * cosElevation,
    y: AutoMovieGeometryMath.sin(elevation),
    z: -AutoMovieGeometryMath.cos(azimuth) * cosElevation,
  };
}
