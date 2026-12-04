import type { AutoMovieVector3Tuple, IAutoMovieHumanFootFrame, IAutoMovieHumanFootHost } from "@automovie/interface";
import { AutoMovieHumanFootPlaces } from "../../../generation/AutoMovieHumanFootPlaces";

export function place(
  name: "left" | "right",
  d: IAutoMovieHumanFootFrame.IDimensions,
  ankle: AutoMovieVector3Tuple,
  scale: number,
): IAutoMovieHumanFootHost.IFrame {
  const sign: number = name === "left" ? 1 : -1;
  const yaw: number = (AutoMovieHumanFootPlaces.YAW * Math.PI) / 180;
  const along: AutoMovieVector3Tuple = [
    Math.cos(yaw),
    0,
    sign * Math.sin(yaw),
  ];
  const back: number =
    AutoMovieHumanFootPlaces.ankle(d.length / scale) * scale;
  const heel: AutoMovieVector3Tuple = [
    ankle[0] - along[0] * back,
    0,
    ankle[2] - along[2] * back,
  ];
  return {
    heel,
    along,
    lateral: [-sign * along[2], 0, sign * along[0]],
    back,
  };
}
