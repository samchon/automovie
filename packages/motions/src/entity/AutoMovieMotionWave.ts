import { AutoMovieEngineWaterSurface } from "@automovie/engine";
import type {
  IAutoMovieWaterSurfaceGerstner,
  IAutoMovieWaterSurfaceSea,
} from "@automovie/interface";

/** Action templates for moving water surfaces. */
export namespace AutoMovieMotionWave {
  /**
   * Stage deep-water waves from authored Gerstner components or a seeded wind sea.
   *
   * Prepare once, then query by film second in any order. Use `at(x, z, t)`
   * for height, normal and water velocity at a world XZ point. Use
   * `particle(x, z, t)` to move a mesh point from its rest XZ coordinates.
   * Pass `ground` as a vehicle's `surface` to bind support at each film second.
   * Coordinates and heights are in metres, with +Y up. Velocity is in m/s.
   *
   * @param surface Still-water level and the authored or seeded wave inputs.
   * @returns The prepared surface or the water engine's refusal with the input
   *   at fault and guidance to correct it.
   * @see {@link AutoMovieEngineWaterSurface.prepare} for admission and read limits.
   * @see {@link https://github.com/blender/blender/blob/2cf106e232cc15a1ce7848a16ec3a9c09bcc17ed/source/blender/modifiers/intern/MOD_ocean.cc#L60-L63 | Blender Ocean modifier time input}
   * @see {@link https://github.com/blender/blender/blob/2cf106e232cc15a1ce7848a16ec3a9c09bcc17ed/source/blender/blenkernel/intern/ocean.cc#L360-L363 | Blender Ocean XZ lookup}
   */
  export function ocean(
    surface: IAutoMovieWaterSurfaceGerstner | IAutoMovieWaterSurfaceSea,
  ): ReturnType<typeof AutoMovieEngineWaterSurface.prepare> {
    return AutoMovieEngineWaterSurface.prepare(surface);
  }
}
