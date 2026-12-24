import type {
  IAutoMovieCompilerFilm,
  IAutoMovieStagedSample,
} from "@automovie/interface";

import type { IStagedScene } from "../staged/IStagedScene";
import { linkFrame } from "../staged/linkFrame";
import { sweepStagedCamera } from "../staged/sweepStagedCamera";
import type { ISceneReader } from "./ISceneReader";

/** Read the bodies of a staging as what moves in a scene. */
export function stagedScene(scene: IStagedScene): ISceneReader {
  const { motion, names, placed, links } = scene;
  const camera: ISceneReader["camera"] = (second, side) =>
    second < motion.interval.start || second > motion.interval.end
      ? null
      : scene.follow(second, side);
  return { camera, read: (second, side): ISceneReader.ISample | null => {
    const followed: ReturnType<typeof camera> = camera(second, side);
    if (!followed) return null;
    const staged: IAutoMovieStagedSample = scene.read(second, side);
    return {
      second, camera: followed,
      moved: [...placed].flatMap((
        [id, { path, iterations }],
      ): ISceneReader.ISample["moved"][number][] => {
        const body: IAutoMovieStagedSample["bodies"][number] = staged.bodies[names.bodies.get(id)!]!;
        return body.type === "present" ?
          [{ placement: { path, iterations }, root: linkFrame(body, 0) }] : [];
      }),
      view: (): ReturnType<ISceneReader.ISample["view"]> => ({
        staged: { motion, sample: staged },
      }),
      sweep: ({ from, to, excluded }): IAutoMovieCompilerFilm.ISweep | null =>
        links && sweepStagedCamera(links, staged,
          { from, to, ball: "camera", excluded: new Set([...excluded].flatMap((id) => names.bodies.get(id) ?? [])) }),
    };
  } };
}
