import { AutoMovieEngineWaterSurface } from "@automovie/engine";
import type {
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "@automovie/interface";

/**
 * Stage deep-water waves from authored Gerstner components or a seeded wind sea.
 *
 * @see {@link AutoMovieEngineWaterSurface.prepare} for admission and read limits.
 * @see {@link https://github.com/blender/blender/blob/2cf106e232cc15a1ce7848a16ec3a9c09bcc17ed/source/blender/modifiers/intern/MOD_ocean.cc#L60-L63 | Blender Ocean modifier time input}
 * @see {@link https://github.com/blender/blender/blob/2cf106e232cc15a1ce7848a16ec3a9c09bcc17ed/source/blender/blenkernel/intern/ocean.cc#L360-L363 | Blender Ocean XZ lookup}
 */
export function ocean(
  surface: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea,
): ReturnType<typeof AutoMovieEngineWaterSurface.prepare> {
  return AutoMovieEngineWaterSurface.prepare(surface);
}
