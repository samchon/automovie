import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm, IAutoMovieCompilerRequest, IAutoMovieFilmView, IAutoMovieStagedSample,
} from "@automovie/interface";

import type { IFilmResult } from "../binding/IFilmResult";
import type { filmQueries } from "../binding/filmQueries";
import type { IStagedScene } from "../staged/IStagedScene";
import { earliestSweep } from "../staged/earliestSweep";
import { linkFrame } from "../staged/linkFrame";
import { sweepStagedCamera } from "../staged/sweepStagedCamera";
import type { ISceneReader } from "./ISceneReader";
import { candidates } from "./candidates";

/** Read the bodies of a staging as what moves in a scene. */
export function stagedScene(
  request: IAutoMovieCompilerRequest,
  queries: ReturnType<typeof filmQueries>,
  scene: IStagedScene,
): ISceneReader {
  const { motion, names, features, placed, links } = scene;
  return { read: (second, side): ISceneReader.ISample | null => {
    if (second < motion.interval.start || second > motion.interval.end) return null;
    const staged: IAutoMovieStagedSample = scene.read(second, side);
    return {
      second, camera: { filmSecond: second, ...(side ? { side } : {}), staged, features },
      moved: [...placed].flatMap(([id, { path, iterations }]): ISceneReader.ISample["moved"][number][] => {
        const body: IAutoMovieStagedSample["bodies"][number] = staged.bodies[names.bodies.get(id)!]!;
        return body.type === "present" ?
          [{ placement: { type: "placement", path, iterations }, root: linkFrame(body, 0) }] : [];
      }),
      // @todo The film view has no place for the state of a staging. The picture of
      // every staged scene waits for it.
      view: (): IFilmResult<Pick<IAutoMovieFilmView, "performance">> => {
        const [error] = AutoMovieGeometryRefusalOperations.unwritten("film.view of a staged scene", { staging: motion.staging }).errors;
        return { success: false, value: null, errors: [{ ...error!, kind: "service", segments: ["scene", "staging"] }] };
      },
      sweep: ({ from, to, radius, obstacles, excluded }): IFilmResult<IAutoMovieCompilerFilm.ISweep> => {
        const still: IFilmResult<IAutoMovieCompilerFilm.ISweep> =
          queries.push(request, { from, to, radius, shapes: candidates(obstacles, from, to, radius) });
        if (!still.success || !links) return still;
        return { success: true, value: earliestSweep([still.value, sweepStagedCamera(links, staged,
          { from, to, ball: "camera", excluded: excluded === undefined ? -1 : names.bodies.get(excluded) ?? -1 })]) };
      },
    };
  } };
}
