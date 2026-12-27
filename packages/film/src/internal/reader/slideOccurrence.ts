import type {
  IAutoMovieConstraintError,
  IAutoMovieFilmView,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import type { ISoundOccurrenceSample } from "../sound-planning/ISoundOccurrenceSample";
import { sampleSoundOccurrence } from "../sound-planning/sampleSoundOccurrence";
import { scrapeSound } from "../sound-planning/scrapeSound";
import { productionSoundFinding } from "../sound-rendering/productionSoundFinding";
import type { ISlide } from "../staged/ISlide";
import { addressText } from "../staged/addressText";
import type { IShotReader } from "./IShotReader";

/**
 * Sample the sound of a slide from where it is fastest, for as long as it lasts.
 *
 * @param rate Seconds of the staging for each second of the film.
 * @returns Null for a slide whose speeds are unknown, which a warning names.
 */
export function slideOccurrence(
  { camera }: Pick<IShotReader, "camera">, slide: ISlide, rate: number, path: string,
): IAutoMovieResult<ISoundOccurrenceSample | null, IAutoMovieConstraintError, null> {
  const id: string = addressText(slide.relation.statement);
  if (slide.unread !== null) return { success: true, value: null, warnings: [{
    ...productionSoundFinding("coverage", path, id, "A relation whose two sides have a speed",
      `${slide.unread} Whether it slides is unknown, so it is silent.`, "Relate a site or a link of each body."),
    severity: "warning" }] };
  const { second, point, power, speeds } = slide;
  const view: IFilmResult<Pick<IAutoMovieFilmView, "camera" | "projection">> = camera(
    second,
  );
  if (!view.success) return { success: false, value: null, errors: [productionSoundFinding("coverage", path, id,
    "A camera that hears the slide", view.errors[0]!.reason, "Correct the placement of the camera.")] };
  return sampleSoundOccurrence(
    {
      id,
      path,
      kind: "contact",
      time: second,
      sound: {
        source: scrapeSound(
          power,
          speeds.map(({ at, value }) => ({ at: at / rate, value })),
        ),
      },
      read: () => ({
        success: true,
        value: { mass: { centroid: point, count: 1, variance: 0 } },
      }),
    },
    () => view.value.camera,
  );
}
