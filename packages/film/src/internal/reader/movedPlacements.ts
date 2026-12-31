import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type { IAutoMovieRigidTransform, IAutoMovieStagedSample } from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

import type { IStagedScene } from "../staged/IStagedScene";
import { carrySite } from "../staged/carrySite";
import type { ISceneReader } from "./ISceneReader";

/** Resolve carrier frames only when a picture or event reads a riding placement. */
export function movedPlacements(
  scene: IStagedScene,
  staged: IAutoMovieStagedSample,
): readonly ISceneReader.IMoved[] {
  const { names, placed } = scene;
  const built: ISceneReader.IMoved[] = [];
  for (const [id, { path, iterations }] of placed) {
    const number = names.bodies.get(id);
    if (number === undefined) continue;
    const body = staged.bodies[number];
    if (body?.type !== "present") continue;
    const carriedCache: WeakMap<
      object,
      IAutoMovieRigidTransform | null
    > = new WeakMap();
    let rootFrame: IAutoMovieRigidTransform | undefined;
    built.push({
      placement: { path, iterations },
      get root(): IAutoMovieRigidTransform {
        rootFrame ??= AutoMovieKinematicsStagedSampling.linkFrame(
          body,
          0,
        );
        return rootFrame;
      },
      carried: (site): IAutoMovieRigidTransform | null => {
        if (carriedCache.has(site)) return carriedCache.get(site)!;
        const at = scene.carriedSite
          ? scene.carriedSite(number, site)
          : carrySite(scene, number, site);
        const result: IAutoMovieRigidTransform | null =
          at &&
          AutoMovieGeometryRigidTransform.prepareCompose(
            AutoMovieKinematicsStagedSampling.linkFrame(body, at.link),
          )(at.transform);
        carriedCache.set(site, result);
        return result;
      },
    });
  }
  return built;
}
