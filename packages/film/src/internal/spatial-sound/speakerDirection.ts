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
    x: -Math.sin(azimuth) * Math.cos(elevation),
    y: Math.sin(elevation),
    z: -Math.cos(azimuth) * Math.cos(elevation),
  };
}
