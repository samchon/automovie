import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IPrepareHumanSkinOptions } from "../IPrepareHumanSkinOptions";
import type { IRegisteredHumanConstruction } from "../IRegisteredHumanConstruction";

/**
 * Name a preparation by all of its construction but the options that cannot change the skin.
 *
 * The store that keeps the archive adds the program that prepared it.
 *
 * @reference [Anny](https://github.com/naver/anny): a result named by its builder and all
 *   arguments
 * @throws {TypeError} When an argument holds a function that `OBSERVERS` does not name.
 */
export function digestHumanSkin(
  { skeleton, bind, mesh, frames, leftFrames, options }: IRegisteredHumanConstruction,
): string {
  const { positions, indices, coordinates, owners, net }: typeof mesh &
    Pick<IRegisteredHumanConstruction.IPacked["mesh"], "net"> = mesh;
  const inputs: IPrepareHumanSkinOptions = { ...options };
  for (const name of OBSERVERS) delete inputs[name];
  return AutoMovieGeometryPlainContentOperations.digestPlainContent({
    builder: "AutoMovieHumanPreparedSkin.prepare",
    skeleton,
    bind,
    mesh: {
      positions, indices, coordinates, owners,
      ...(net && { net }),
    },
    frames,
    leftFrames,
    options: inputs,
  });
}

/** The options that watch a preparation or say where it runs. The skin is the same with any of them. */
const OBSERVERS = [
  "onStage",
  "onSubStage",
  "onContactProgress",
  "divide",
  "keep",
] as const;
