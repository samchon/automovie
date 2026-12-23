import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide, IAutoMovieAffordance, IAutoMovieCompilerEnvironment, IAutoMovieEnvironment,
  IAutoMovieEnvironmentLightSet, IAutoMovieFilmView, IAutoMovieFlameCue, IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import { placementMatches } from "../reader/placementMatches";
import type { IFlameSurface } from "./IFlameSurface";
import { prepareFlameSurface } from "./prepareFlameSurface";

/**
 * Evaluate the checked flames of a shot, and the lights that they feed.
 *
 * A flame rises straight up in the world from its emitter, however the emitter
 * is held: hot gas follows gravity and not the candle. A glowing disc keeps the
 * emitter's frame. A named light gives the flame its colour and, over the
 * flame's expected area, its luminance. The light's own intensity then follows
 * the area, about its declared value, and is 0 while the flame does not burn.
 */
export function prepareFlames(
  cues: NonNullable<IBinding["shot"]["flames"]>,
  draws: readonly IAutoMovieCompilerEnvironment.IDraw[],
  placements: readonly IAutoMovieEnvironment.IPlacement[],
  lighting: IAutoMovieFilmView["lighting"],
): (
  second: number,
  side: AutoMovieCompilerSide | undefined,
  subjects: readonly Pick<IAutoMoviePerformanceReader.ISubject, "placement" | "root">[],
) => Pick<IAutoMovieFilmView, "flames" | "lighting"> {
  const prepared = cues.map((cue) => {
    const surface: IFlameSurface = prepareFlameSurface(cue);
    const site: IAutoMovieAffordance["frame"] = draws.find((draw): boolean => draw.placement === cue.node)!
      .model.affordances!.find((item): boolean => item.id === cue.emitter)!.frame;
    const light: IAutoMovieEnvironmentLightSet.IEmitter["light"] | null =
      lighting?.lights.find((item): boolean => item.light.id === cue.light)?.light ?? null;
    const emission: IAutoMovieFlameCue.IEmission = cue.emission ??
      { color: light!.color, luminance: light!.intensity / surface.mean };
    return { cue, surface, site, light, emission,
      placement: placements.find((item): boolean => item.id === cue.node) };
  });
  return (second, side, subjects) => {
    const intensities: Map<string, number> = new Map();
    const flames: IAutoMovieFilmView.IFlame[] = prepared.map(({ cue, surface, site, light, emission, placement }) => {
      const { mesh, area } = surface.read(second);
      const visible: boolean = !cue.on || (side === "left" ?
        cue.on.start < second && second <= cue.on.end : cue.on.start <= second && second < cue.on.end);
      if (light) intensities.set(light.id, visible ? light.intensity * area / surface.mean : 0);
      const root: IAutoMovieRigidTransform | undefined = placement &&
        (subjects.find((subject): boolean => placementMatches(placement, subject.placement))?.root ?? placement.frame);
      return {
        id: cue.id, node: cue.node, visible, mesh,
        // @todo `IAutoMovieFlameCue` declares no wind and no gravity. Once a
        // scene carries a field of air, the flame rises along its buoyant flow.
        frame: { position: site.translation, rotation: surface.rises && root ?
          AutoMovieGeometryQuaternion.inverse(root.rotation) : site.rotation },
        emission: { color: emission.color, luminance: emission.luminance },
      };
    });
    return { flames, lighting: !intensities.size ? lighting : {
      ...lighting!, lights: lighting!.lights.map((item): IAutoMovieEnvironmentLightSet.IEmitter => {
        const intensity: number | undefined = intensities.get(item.light.id);
        return intensity === undefined ? item : { ...item, light: { ...item.light, intensity } };
      }),
    } };
  };
}
