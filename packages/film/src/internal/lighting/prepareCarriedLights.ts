import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFilmView,
  IAutoMovieModelPlace,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ISceneReader } from "../reader/ISceneReader";
import { placementMatches } from "../reader/placementMatches";

/**
 * Prepare what takes each practical light along with the emitter it stands at.
 *
 * A light keeps its place about its emitter, so a carried lamp lights from where it
 * is. A light whose emitter is no affordance of the model goes with the model as a
 * whole. Where an emitter stands at rest is found once for all seconds.
 */
export function prepareCarriedLights(
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
  placements: readonly IAutoMovieEnvironment.IPlacement[],
): (
  lighting: IAutoMovieFilmView["lighting"],
  moved: ISceneReader.ISample["moved"],
) => IAutoMovieFilmView["lighting"] {
  const emitters: Map<string, Map<string, IEmitterAtRest | null>> = new Map();
  function emitterOf(
    { entryId, affordanceId }: NonNullable<IAutoMovieEnvironmentLightSet.IEmitter["practical"]>,
  ): IEmitterAtRest | null {
    let known: Map<string, IEmitterAtRest | null> | undefined = emitters.get(
      entryId,
    );
    if (known === undefined) emitters.set(entryId, known = new Map());
    let emitter: IEmitterAtRest | null | undefined = known.get(affordanceId);
    if (emitter === undefined) {
      const placement: IAutoMovieEnvironment.IPlacement | undefined =
        placements.find(({ id }): boolean => id === entryId);
      const site: IAutoMovieModelPlace | undefined = placement && draws
        .find((draw): boolean => draw.placement === placement.id)
        ?.model.affordances?.find(({ id }): boolean => id === affordanceId);
      emitter = placement === undefined ? null : {
        placement,
        site,
        place: AutoMovieGeometryRigidTransform.prepareRelative(placement.frame),
        siteRelative: site && AutoMovieGeometryRigidTransform.prepareRelative(
          AutoMovieGeometryRigidTransform.prepareCompose(placement.frame)({
            position: site.frame.translation,
            rotation: site.frame.rotation,
          }),
        ),
      };
      known.set(affordanceId, emitter);
    }
    return emitter;
  }

  return (lighting, moved): IAutoMovieFilmView["lighting"] => {
    if (!lighting || !moved.length) return lighting;
    let carried: boolean = false;
    const lights: IAutoMovieEnvironmentLightSet.IEmitter[] = lighting.lights.map(
      (item): IAutoMovieEnvironmentLightSet.IEmitter => {
        const { light, practical } = item;
        const emitter: IEmitterAtRest | null = practical && emitterOf(practical);
        const body: ISceneReader.IMoved | null | undefined =
          emitter &&
          moved.find((one): boolean => placementMatches(emitter.placement, one.placement));
        if (!emitter || !body) return item;
        const now: IAutoMovieRigidTransform | null = emitter.site
          ? body.carried(emitter.site)
          : null;
        const place: IAutoMovieRigidTransform =
          AutoMovieGeometryRigidTransform.prepareCompose(now ?? body.root)(
            (now ? emitter.siteRelative! : emitter.place)({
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
  };
}

/** Where the emitter of a light stands while nothing has moved. */
interface IEmitterAtRest {
  readonly placement: IAutoMovieEnvironment.IPlacement;
  readonly site: IAutoMovieModelPlace | undefined;

  /** From the world to the frame of the placement. */
  readonly place: ReturnType<typeof AutoMovieGeometryRigidTransform.prepareRelative>;

  /** From the world to the frame of the emitter, where the model has it. */
  readonly siteRelative: ReturnType<typeof AutoMovieGeometryRigidTransform.prepareRelative> | undefined;
}
