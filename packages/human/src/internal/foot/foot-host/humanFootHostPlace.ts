import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootHost,
} from "@automovie/interface";

import { humanFootPlacesAnkle } from "../foot-places/humanFootPlacesAnkle";

/**
 * The foot's frame: the feet parallel as in the Neutral-0 position
 * (`docs/sources/dguv-f4030-neutral-zero.md`), the heel behind the ankle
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
  const back: number =
    humanFootPlacesAnkle(d.length / scale) * scale;
  return {
    heel: [ankle[0] - back, 0, ankle[2]],
    along: [1, 0, 0],
    lateral: [0, 0, sign],
    back,
  };
}
