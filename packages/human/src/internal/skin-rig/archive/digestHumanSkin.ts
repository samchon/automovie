import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

import type { IPrepareHumanSkinOptions } from "../IPrepareHumanSkinOptions";
import { PREPARED_SKIN_VERSION } from "./PREPARED_SKIN_VERSION";
import { digestHumanSkinTables } from "./digestHumanSkinTables";
import { digestSkinArgument } from "./digestSkinArgument";
import { digestSkinField } from "./digestSkinField";

/**
 * Hash the builder and sorted arguments as Anny's cache_builder does
 * (naver/anny@8f35dc2d, src/anny/models/model_data.py). Hash each flat mesh
 * field as little-endian doubles to preserve every bit without a mesh-sized
 * string. The builder name stays constant under bundler minification.
 */
export function digestHumanSkin(
  mesh: IAutoMovieConstructionRealization.IMesh,
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  options: IPrepareHumanSkinOptions,
): string {
  const tongueContact: boolean =
    mesh.owners.includes("mouth.sac") &&
    options.mouthPieces?.some(
      (
        piece: NonNullable<IPrepareHumanSkinOptions["mouthPieces"]>[number],
      ): boolean =>
        piece.name === "mouth.tongue",
    ) === true;
  return digestSkinArgument({
    builder: "AutoMovieHumanPreparedSkin.prepare",
    version: PREPARED_SKIN_VERSION,
    positions: digestSkinField(mesh.positions),
    indices: digestSkinField(mesh.indices),
    coordinates: digestSkinField(mesh.coordinates),
    owners: mesh.owners,
    frames: Object.fromEntries(frames),
    // prepareHumanSkin reads bodyRig truthily, so every truthy value prepares
    // the same skin. Hash the normalized flag so equivalent inputs share one
    // identity and a false flag stops invalidating the cache.
    options: {
      ...options,
      leftFrames: options.leftFrames && Object.fromEntries(options.leftFrames),
      bodyRig: options.bodyRig ? true : undefined,
    },
    data: digestHumanSkinTables({
      tongueContact,
      contact: options.contact !== false,
      eyes: (options.eyePieces?.length ?? 0) !== 0,
      bodyRig: Boolean(options.bodyRig),
    }),
  });
}
