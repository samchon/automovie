import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentLightSet,
  IAutoMovieFilmView,
  IAutoMovieFlameCue,
  IAutoMovieModelPlace,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { ISceneReader } from "../reader/ISceneReader";
import { indexMovedPlacements } from "../reader/indexMovedPlacements";
import type { prepareRidingPlaces } from "../reader/prepareRidingPlaces";
import type { IFlameSurface } from "./IFlameSurface";
import { prepareFlameSurface } from "./prepareFlameSurface";
import type { resolveShotFlames } from "./resolveShotFlames";

/**
 * Evaluate the checked flames of a shot, and the lights that they feed.
 *
 * A flame rises against gravity from its emitter, however the emitter is held:
 * hot gas does not follow the candle. Wind bends it. A glowing bed keeps the
 * emitter's frame. Both stand where the link that carries the emitter has taken
 * it. A named light gives the flame its colour and, over the flame's expected
 * area, its luminance. The light's own intensity then follows the area, about its
 * declared value, and is 0 while the flame does not burn.
 */
export function prepareFlames(
  cues: NonNullable<IBinding["shot"]["flames"]>,
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
  placements: readonly IAutoMovieEnvironment.IPlacement[],
  lighting: IAutoMovieFilmView["lighting"],
  resolved?: readonly resolveShotFlames.IResolvedCue[],
): (
  second: number,
  side: AutoMovieCompilerSide | undefined,
  moved: ISceneReader.ISample["moved"],
  ridingTable?: prepareRidingPlaces.IPosedTable | null,
  movedIndex?: ReadonlyMap<string, ISceneReader.IMoved>,
) => Pick<IAutoMovieFilmView, "flames" | "lighting"> {
  const prepared = resolved !== undefined
    ? resolved.map(({ cue, site, light, placement }) => {
        const surface: IFlameSurface = prepareFlameSurface(cue);
        const emission: IAutoMovieFlameCue.IEmission = cue.emission ??
          { color: light!.color, luminance: light!.intensity / surface.mean };
        return { cue, surface, site, light, emission, placement };
      })
    : (() => {
        const drawByPlacement: Map<string, IAutoMovieCompilerEnvironment.IDraw> =
          new Map();
        for (const draw of draws) {
          if (!drawByPlacement.has(draw.placement))
            drawByPlacement.set(draw.placement, draw);
        }
        const placementById: Map<string, IAutoMovieEnvironment.IPlacement> =
          new Map();
        for (const placement of placements) {
          if (!placementById.has(placement.id))
            placementById.set(placement.id, placement);
        }
        const lightById: Map<
          string,
          IAutoMovieEnvironmentLightSet.IEmitter["light"]
        > = new Map();
        if (lighting !== null) {
          for (const item of lighting.lights) {
            if (!lightById.has(item.light.id))
              lightById.set(item.light.id, item.light);
          }
        }
        const affordancesByDraw: WeakMap<
          IAutoMovieCompilerEnvironment.IDraw,
          Map<string, IAutoMovieModelPlace>
        > = new WeakMap();
        return cues.map((cue) => {
          const surface: IFlameSurface = prepareFlameSurface(cue);
          const draw: IAutoMovieCompilerEnvironment.IDraw =
            drawByPlacement.get(cue.node)!;
          let affordances = affordancesByDraw.get(draw);
          if (affordances === undefined) {
            affordances = new Map();
            for (const item of draw.model.affordances ?? []) {
              if (!affordances.has(item.id)) affordances.set(item.id, item);
            }
            affordancesByDraw.set(draw, affordances);
          }
          const site: IAutoMovieModelPlace = affordances.get(cue.emitter)!;
          const light: IAutoMovieEnvironmentLightSet.IEmitter["light"] | null =
            cue.light === undefined ? null : (lightById.get(cue.light) ?? null);
          const emission: IAutoMovieFlameCue.IEmission = cue.emission ??
            { color: light!.color, luminance: light!.intensity / surface.mean };
          return {
            cue,
            surface,
            site,
            light,
            emission,
            placement: placementById.get(cue.node),
          };
        });
      })();
  return (second, side, moved, ridingTable, movedIndex) => {
    const byKey: ReadonlyMap<string, ISceneReader.IMoved> | undefined =
      movedIndex ??
      (moved.length > 0 && prepared.length > 0
        ? indexMovedPlacements(moved)
        : undefined);
    const intensities: Map<string, number> = new Map();
    const flames: IAutoMovieFilmView.IFlame[] = prepared.map((
      { cue, surface, site, light, emission, placement },
    ) => {
      const sample: IFlameSurface.ISample = surface.read(second);
      const visible: boolean = !cue.on || (side === "left" ?
        cue.on.start < second && second <= cue.on.end : cue.on.start <= second && second < cue.on.end);
      if (light)
        intensities.set(light.id, visible ? light.intensity * sample.area / surface.mean : 0);
      const body: ISceneReader.IMoved | undefined =
        placement && byKey !== undefined
          ? byKey.get(indexMovedPlacements.key(placement))
          : undefined;
      const ridingDelta: IAutoMovieRigidTransform | undefined =
        body === undefined &&
        placement !== undefined &&
        ridingTable !== undefined &&
        ridingTable !== null
          ? ridingTable.deltaForPlacement(placement.id)
          : undefined;
      const root: IAutoMovieRigidTransform | undefined =
        body?.root ??
        (ridingDelta !== undefined && placement !== undefined
          ? AutoMovieGeometryRigidTransform.prepareCompose(ridingDelta)(
              placement.frame,
            )
          : placement?.frame);
      const rootInv: IAutoMovieQuaternion | null = root
        ? AutoMovieGeometryQuaternion.inverse(root.rotation)
        : null;
      const carried: IAutoMovieRigidTransform | null = body?.carried(site) ?? null;
      // A flame is drawn in the axes of its prop.
      const held: IAutoMovieRigidTransform = carried && root && rootInv
        ? {
            position: AutoMovieGeometryQuaternion.rotateVector(
              rootInv,
              AutoMovieGeometryVector3.subtract(carried.position, root.position),
            ),
            rotation: AutoMovieGeometryQuaternion.normalize(
              AutoMovieGeometryQuaternion.multiply(rootInv, carried.rotation),
            ),
          }
        : { position: site.frame.translation, rotation: site.frame.rotation };
      return {
        id: cue.id, node: cue.node, visible,
        // Its triangles are made when somebody reads them, which nobody does for a flame that is out.
        get mesh(): IAutoMovieFilmView.IFlame["mesh"] {
          return sample.mesh;
        },
        frame: { position: held.position, rotation: surface.rise && rootInv ?
          AutoMovieGeometryQuaternion.multiply(rootInv, surface.rise) : held.rotation },
        emission: { color: emission.color, luminance: emission.luminance },
        translucent: surface.rise !== null,
      };
    });
    return {
      flames,
      lighting: !intensities.size
        ? lighting
        : {
            ...lighting!,
            lights: lighting!.lights.map(
              (item): IAutoMovieEnvironmentLightSet.IEmitter => {
                const intensity: number | undefined = intensities.get(
                  item.light.id,
                );
                return intensity === undefined
                  ? item
                  : { ...item, light: { ...item.light, intensity } };
              },
            ),
          },
    };
  };
}
