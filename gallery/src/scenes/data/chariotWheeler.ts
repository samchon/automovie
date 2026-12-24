import { AutoMovieArchetypeHorse } from "@automovie/archetypes";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { GALLERY_GAITS } from "../../playground/data/GALLERY_GAITS";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneBuild } from "./SceneBuild";

/**
 * A harnessed horse beside a chariot's pole, as high as the pole's head and with its
 * shoulder at it, on the chariot's own course. On a straight the axle and both horses
 * cover the same way at every second.
 *
 * @param chariot The chariot it draws.
 * @param subject The horse's id.
 * @param x Metres to the left of the pole.
 * @param pole The pole's head from the chariot's origin.
 * @returns The horse.
 */
export function chariotWheeler(
  chariot: IPlaygroundComposition.IObject,
  subject: string,
  x: number,
  pole: IAutoMovieVector3,
): IPlaygroundComposition.IObject {
  const shoulder: number = (AutoMovieArchetypeHorse.BODY.lengths.trunk * pole.y) / 2;
  return {
    ...SceneBuild.stock(subject, "harnessedHorse", x, chariot.z + pole.z - shoulder, 0, { withersHeight: pole.y }),
    gait: GALLERY_GAITS.equine,
    ...(chariot.trajectory === undefined ? {} : { trajectory: chariot.trajectory }),
  };
}
