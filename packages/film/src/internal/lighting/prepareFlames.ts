import {
  AutoMovieGeometryQuaternion,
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
import { placementMatches } from "../reader/placementMatches";
import type { IFlameSurface } from "./IFlameSurface";
import { prepareFlameSurface } from "./prepareFlameSurface";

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
): (
  second: number,
  side: AutoMovieCompilerSide | undefined,
  moved: ISceneReader.ISample["moved"],
) => Pick<IAutoMovieFilmView, "flames" | "lighting"> {
  const prepared = cues.map((cue) => {
    const surface: IFlameSurface = prepareFlameSurface(cue);
    const site: IAutoMovieModelPlace = draws.find((draw): boolean => draw.placement === cue.node)!
      .model.affordances!.find((item): boolean => item.id === cue.emitter)!;
    const light: IAutoMovieEnvironmentLightSet.IEmitter["light"] | null =
      lighting?.lights.find((item): boolean => item.light.id === cue.light)?.light ?? null;
    const emission: IAutoMovieFlameCue.IEmission = cue.emission ??
      { color: light!.color, luminance: light!.intensity / surface.mean };
    return { cue, surface, site, light, emission,
      placement: placements.find((item): boolean => item.id === cue.node) };
  });
  return (second, side, moved) => {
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
        placement && moved.length > 0
          ? moved.find((item): boolean => placementMatches(placement, item.placement))
          : undefined;
      const root: IAutoMovieRigidTransform | undefined = body?.root ?? placement?.frame;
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
