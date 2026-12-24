import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFilmView,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ISceneReader } from "../reader/ISceneReader";
import { placementMatches } from "../reader/placementMatches";

/**
 * Take each practical light along with the emitter it stands at.
 *
 * A light keeps its place about its emitter, so a carried lamp lights from where it
 * is. A light whose emitter is no affordance of the model goes with the model as a
 * whole.
 */
export function carryLights(
  lighting: IAutoMovieFilmView["lighting"],
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
  placements: readonly IAutoMovieEnvironment.IPlacement[],
  moved: ISceneReader.ISample["moved"],
): IAutoMovieFilmView["lighting"] {
  if (!lighting || !moved.length) return lighting;
  let carried: boolean = false;
  const lights: IAutoMovieEnvironmentLightSet.IEmitter[] = lighting.lights.map(
    (item): IAutoMovieEnvironmentLightSet.IEmitter => {
      const { light, practical } = item;
      const placement: IAutoMovieEnvironment.IPlacement | undefined =
        practical === null
          ? undefined
          : placements.find(({ id }): boolean => id === practical.entryId);
      const body: ISceneReader.IMoved | undefined =
        placement &&
        moved.find((one): boolean => placementMatches(placement, one.placement));
      if (!placement || !body) return item;
      const site: IAutoMovieAffordance | undefined = draws
        .find((draw): boolean => draw.placement === placement.id)
        ?.model.affordances?.find(({ id }): boolean => id === practical!.affordanceId);
      const now: IAutoMovieRigidTransform | null = site
        ? body.carried(site)
        : null;
      const rest: IAutoMovieRigidTransform = now
        ? AutoMovieGeometryRigidTransform.prepareCompose(placement.frame)({
            position: site!.frame.translation,
            rotation: site!.frame.rotation,
          })
        : placement.frame;
      const place: IAutoMovieRigidTransform =
        AutoMovieGeometryRigidTransform.prepareCompose(now ?? body.root)(
          AutoMovieGeometryRigidTransform.prepareRelative(rest)({
            position: light.transform.translation,
            rotation: light.transform.rotation,
          }),
        );
      carried = true;
      return {
        ...item,
        light: {
          ...light,
          transform: {
            translation: place.position,
            rotation: place.rotation,
            scale: light.transform.scale,
          },
        },
      };
    },
  );
  return carried ? { ...lighting, lights } : lighting;
}
