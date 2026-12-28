import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieRigidTransform,
  IAutoMovieStagedSample,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

import type { ICameraLinks } from "../staged/ICameraLinks";
import type { IStagedScene } from "../staged/IStagedScene";
import { carrySite } from "../staged/carrySite";
import { prepareCameraSweep } from "../staged/prepareCameraSweep";
import type { ISceneReader } from "./ISceneReader";

/** Read the bodies of a staging as what moves in a scene. */
export function stagedScene(scene: IStagedScene): ISceneReader {
  const { motion, names, placed } = scene;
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
        if (movedCache === undefined) {
          const built: ISceneReader.IMoved[] = [];
          for (const [id, { path, iterations }] of placed) {
            const number: number = names.bodies.get(id)!;
            const body: IAutoMovieStagedSample["bodies"][number] =
              staged.bodies[number]!;
            if (body.type !== "present") continue;
            built.push({
              placement: { path, iterations },
              root: AutoMovieKinematicsStagedSampling.linkFrame(body, 0),
              carried: (site): IAutoMovieRigidTransform | null => {
                const at: ReturnType<typeof carrySite> = carrySite(
                  scene,
                  number,
                  site,
                );
                return (
                  at &&
                  AutoMovieGeometryRigidTransform.prepareCompose(
                    AutoMovieKinematicsStagedSampling.linkFrame(body, at.link),
                  )(at.transform)
                );
              },
            });
          }
          movedCache = built;
        }
        return movedCache;
      },
      view: (): ReturnType<ISceneReader.ISample["view"]> => ({
        staged: { motion, sample: staged },
      }),
      sweep: ({ from, to, excluded }): IAutoMovieCompilerFilm.ISweep | null => {
        const links: ICameraLinks | null = scene.links().value;
        return links && prepareCameraSweep(links, staged)(
          { from, to, ball: "camera", excluded: new Set([...excluded].flatMap((
            id,
          ) => names.bodies.get(id) ?? [])) });
      },
    };
  } };
}
