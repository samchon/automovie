import type {
  IAutoMovieCompilerFilm,
  IAutoMovieStagedSample,
} from "@automovie/interface";

import type { ICameraLinks } from "../staged/ICameraLinks";
import type { IStagedScene } from "../staged/IStagedScene";
import { prepareCameraSweep } from "../staged/prepareCameraSweep";
import type { ISceneReader } from "./ISceneReader";
import { movedPlacements } from "./movedPlacements";

/** Read the bodies of a staging as what moves in a scene. */
export function stagedScene(scene: IStagedScene): ISceneReader {
  const { motion, names } = scene;
  const camera: ISceneReader["camera"] = (second, side) =>
    second < motion.interval.start || second > motion.interval.end
      ? null
      : scene.follow(second, side);
  return { camera, read: (second, side): ISceneReader.ISample | null => {
    const followed: ReturnType<typeof camera> = camera(second, side);
    if (!followed) return null;
    const staged: IAutoMovieStagedSample = scene.read(second, side);
    let movedCache: readonly ISceneReader.IMoved[] | undefined;
    return {
      second,
      camera: followed,
      get moved(): readonly ISceneReader.IMoved[] {
        movedCache ??= movedPlacements(scene, staged);
        return movedCache;
      },
      view: (): ReturnType<ISceneReader.ISample["view"]> => ({
        staged: { motion, sample: staged },
      }),
      sweep: ({ from, to, excluded }): IAutoMovieCompilerFilm.ISweep | null => {
        const links: ICameraLinks | null = scene.links(second, side).value;
        return links && prepareCameraSweep(links, staged)(
          { from, to, ball: "camera", excluded: new Set([...excluded].flatMap((
            id,
          ) => names.bodies.get(id) ?? [])) });
      },
    };
  } };
}
