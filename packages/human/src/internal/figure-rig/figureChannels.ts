import {
  AutoMovieGeometryArkitChannels,
  AutoMovieGeometryExpressionChannelsOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigChannel } from "@automovie/interface";

/**
 * The weights that move the drawn face, from 0 at rest to 1.
 *
 * The names are those of `AutoMovieFacialControlChannel`. Where the eyes turn as joints,
 * no weight turns them as well.
 *
 * @param eyes Whether the rig has eyes that turn.
 */
export function figureChannels(eyes: boolean): readonly IAutoMovieRigChannel[] {
  return [...AutoMovieGeometryArkitChannels, ...Object.keys(AutoMovieGeometryExpressionChannelsOperations.FACIAL_CHANNEL_PROJECTION)]
    .filter((id) => !eyes || !id.startsWith("eyeLook"))
    .map((id): IAutoMovieRigChannel => ({ id, unit: "share", range: { least: 0, most: 1 }, rest: 0 }));
}
