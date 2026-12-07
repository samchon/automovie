import type { AutoMovieVector3Tuple, IAutoMovieHumanFootFrame, IAutoMovieHumanFootHost } from "@automovie/interface";
import { HUMAN_FOOT_PLACES_YAW } from "../foot-places/HUMAN_FOOT_PLACES_YAW";
import { humanFootPlacesAnkle } from "../foot-places/humanFootPlacesAnkle";

/**
 * The foot's frame: the axis turned out by its yaw, the heel behind the ankle
 * centre by the ankle's place along the foot (`AutoMovieHumanFootPlaces`).
 *
 * @param name The side.
 * @param d The foot's dimensions, calibration mm.
 * @param ankle The ankle centre.
 * @param scale Calibration millimetres per world millimetre.
 * @returns The frame.
 */
export function humanFootHostPlace(
  name: "left" | "right",
  d: IAutoMovieHumanFootFrame.IDimensions,
  ankle: AutoMovieVector3Tuple,
  scale: number,
): IAutoMovieHumanFootHost.IFrame {
  const sign: number = name === "left" ? 1 : -1;
  const yaw: number = (HUMAN_FOOT_PLACES_YAW * Math.PI) / 180;
  const along: AutoMovieVector3Tuple = [
    Math.cos(yaw),
    0,
    sign * Math.sin(yaw),
  ];
  const back: number =
    humanFootPlacesAnkle(d.length / scale) * scale;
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
