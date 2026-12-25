import type { IAutoMovieRigChannel } from "@automovie/interface";

import { HUMAN_FACE_BASE_NAMES } from "../face-channels/HUMAN_FACE_BASE_NAMES";
import { HUMAN_FACE_STAND_INS } from "../face-channels/HUMAN_FACE_STAND_INS";

/**
 * The weights that move the drawn face, from 0 at rest to 1.
 *
 * The names are those of `AutoMovieHumanFaceChannel`. Where the eyes turn as joints,
 * no weight turns them as well.
 *
 * @param eyes Whether the rig has eyes that turn.
 */
export function figureChannels(eyes: boolean): readonly IAutoMovieRigChannel[] {
  return [...HUMAN_FACE_BASE_NAMES, ...Object.keys(HUMAN_FACE_STAND_INS)]
    .filter((id) => !eyes || !id.startsWith("eyeLook"))
    .map((id): IAutoMovieRigChannel => ({ id, unit: "share", range: { least: 0, most: 1 }, rest: 0 }));
}
