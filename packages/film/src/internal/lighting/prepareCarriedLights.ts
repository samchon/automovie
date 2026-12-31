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
import { indexMovedPlacements } from "../reader/indexMovedPlacements";
import type { prepareRidingPlaces } from "../reader/prepareRidingPlaces";
import type { resolveShotFlames } from "./resolveShotFlames";

/**
 * Prepare what takes each practical light along with the emitter it stands at.
 *
 * A light keeps its place about its emitter, so a carried lamp lights from where it
 * is. A light whose emitter is no affordance of the model goes with the model as a
 * whole. Lights mounted inside a moving riding place follow the shared posed riding
 * table without double-transforming staged bodies. Where an emitter stands at rest is
 * found once for all seconds.
 */
export function prepareCarriedLights(
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
  placements: readonly IAutoMovieEnvironment.IPlacement[],
  index?: resolveShotFlames.IIndex,
): (
  lighting: IAutoMovieFilmView["lighting"],
  moved: ISceneReader.ISample["moved"],
  ridingTable?: prepareRidingPlaces.IPosedTable | null,
  movedIndex?: ReadonlyMap<string, ISceneReader.IMoved>,
) => IAutoMovieFilmView["lighting"] {
  // Defer reading lazy `index.placementsById` / `index.drawsByPlacement` getters
  // until an actual practical socket demands `emitterOf` (#9045).
  let placementsById: ReadonlyMap<string, IAutoMovieEnvironment.IPlacement> | undefined;
  let drawsByPlacement: ReadonlyMap<
    string,
    readonly IAutoMovieCompilerEnvironment.IDraw[]
  > | undefined;
  const localAffordances: WeakMap<
    IAutoMovieCompilerEnvironment.IDraw,
    Map<string, IAutoMovieModelPlace>
  > = new WeakMap();
  function ensureIndexes(): void {
    if (placementsById === undefined) {
      if (index !== undefined) {
        placementsById = index.placementsById;
      } else {
        const map = new Map<string, IAutoMovieEnvironment.IPlacement>();
        for (const placement of placements) {
          if (!map.has(placement.id)) map.set(placement.id, placement);
        }
        placementsById = map;
      }
    }
    if (drawsByPlacement === undefined) {
      if (index !== undefined) {
        drawsByPlacement = index.drawsByPlacement;
      } else {
        const map = new Map<string, IAutoMovieCompilerEnvironment.IDraw[]>();
        for (const draw of draws) {
          const list = map.get(draw.placement);
          if (list === undefined) map.set(draw.placement, [draw]);
          else list.push(draw);
        }
        drawsByPlacement = map;
      }
    }
  }
  function siteFor(
    draw: IAutoMovieCompilerEnvironment.IDraw | undefined,
    affordanceId: string,
  ): IAutoMovieModelPlace | undefined {
    if (draw === undefined) return undefined;
    if (index !== undefined) {
      return index.affordancesFor(draw).get(affordanceId)?.[0];
    }
    let map = localAffordances.get(draw);
    if (map === undefined) {
      map = new Map();
      for (const site of draw.model.affordances ?? []) {
        if (!map.has(site.id)) map.set(site.id, site);
      }
      localAffordances.set(draw, map);
    }
    return map.get(affordanceId);
  }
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
      ensureIndexes();
      const placement: IAutoMovieEnvironment.IPlacement | undefined =
        placementsById!.get(entryId);
      const draw: IAutoMovieCompilerEnvironment.IDraw | undefined =
        placement === undefined ? undefined : drawsByPlacement!.get(entryId)?.[0];
      const site: IAutoMovieModelPlace | undefined = siteFor(draw, affordanceId);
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

  return (lighting, moved, ridingTable, movedIndex): IAutoMovieFilmView["lighting"] => {
    const hasRidingDeltas: boolean =
      ridingTable !== undefined &&
      ridingTable !== null &&
      ridingTable.deltas !== null;
    if (!lighting || (!moved.length && !hasRidingDeltas)) return lighting;
    const hasAnyPractical: boolean = lighting.lights.some(
      (item): boolean => item.practical !== null && item.practical !== undefined,
    );
    if (!hasAnyPractical && !hasRidingDeltas) return lighting;
    const byKey: ReadonlyMap<string, ISceneReader.IMoved> | undefined =
      hasAnyPractical
        ? (movedIndex ??
            (moved.length > 0 ? indexMovedPlacements(moved) : undefined))
        : undefined;
    let carried: boolean = false;
    const lights: IAutoMovieEnvironmentLightSet.IEmitter[] = lighting.lights.map(
      (item): IAutoMovieEnvironmentLightSet.IEmitter => {
        const { light, practical } = item;
        const emitter: IEmitterAtRest | null =
          practical !== null && practical !== undefined && byKey !== undefined
            ? emitterOf(practical)
            : null;
        const body: ISceneReader.IMoved | undefined =
          emitter !== null && byKey !== undefined
            ? byKey.get(indexMovedPlacements.key(emitter.placement))
            : undefined;
        if (emitter && body) {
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
        }
        if (hasRidingDeltas) {
          const delta: IAutoMovieRigidTransform | undefined =
            practical !== null && practical !== undefined
              ? ridingTable!.deltaForPlacement(practical.entryId)
              : (ridingTable!.deltaForPlacement(light.id) ??
                ridingTable!.deltaForPath(light.id.split("/")));
          if (delta !== undefined) {
            const place: IAutoMovieRigidTransform =
              AutoMovieGeometryRigidTransform.prepareCompose(delta)({
                position: light.transform.translation,
                rotation: light.transform.rotation,
              });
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
          }
        }
        return item;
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
