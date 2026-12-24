import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IAutoMovieHumanSegmentFrame } from "../../../typings/IAutoMovieHumanSegmentFrame";
import type { IPrepareHumanSkinOptions } from "../IPrepareHumanSkinOptions";

/**
 * Name a preparation by all its arguments but those that cannot change the skin.
 *
 * The store that keeps the archive adds the program that prepared it.
 *
 * @reference naver/anny 8f35dc2df1 (Apache-2.0), `src/anny/models/model_data.py`
 *   `cache_builder`. The method is taken: a result is named by its builder and all
 *   arguments.
 * @throws {TypeError} When an argument holds a function that `OBSERVERS` does not name.
 */
export function digestHumanSkin(
  { positions, indices, coordinates, owners }: IAutoMovieConstructionRealization.IMesh,
  frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>,
  options: IPrepareHumanSkinOptions,
): string {
  const inputs: IPrepareHumanSkinOptions = { ...options };
  for (const name of OBSERVERS) delete inputs[name];
  return AutoMovieGeometryPlainContentOperations.digestPlainContent({
    builder: "AutoMovieHumanPreparedSkin.prepare",
    mesh: { positions, indices, coordinates, owners },
    frames,
    options: inputs,
  });
}

/** The options that watch a preparation or say where it runs. The skin is the same with any of them. */
const OBSERVERS = ["onStage", "onSubStage", "onContactProgress", "divide", "keep"] as const;
