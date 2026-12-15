import type {
  IAutoMovieClip,
  IAutoMovieCompilePracticalLightMotion,
  IAutoMoviePracticalSurfaceTrack,
  IAutoMovieShot,
  IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";

import { compilePracticalLightClip } from "../../internal/shot-practicals/compilePracticalLightClip";
import { preparePracticalLightTimes } from "../../internal/shot-practicals/preparePracticalLightTimes";
import { samplePracticalPropWorlds } from "../../internal/shot-practicals/samplePracticalPropWorlds";
import { selectPracticalPropClips } from "../../internal/shot-practicals/selectPracticalPropClips";

/** Compile practical lights and sample practical surface materials. */
export namespace AutoMovieCorePractical {
  /**
   * Bake the position, aim and optional switching of a practical light from a
   * prop's existing motion. Darius Khondji describes using the actors'
   * flashlights as visible sources in [American Cinematographer's account of
   * Seven](https://theasc.com/article/seven-cinematography-khondji-fincher/).
   *
   * Place the emitter at each requested instant using the same shot-local
   * object-motion sampler as baked prop placement. Translation, rotation and
   * scale inherit the staged prop values until their respective channels begin.
   * Emit linear position and spot rotation tracks for resolveShotLighting.
   * Alignment is exact at the bake samples and interpolated between samples.
   * Intensity switches at exact interval boundaries independently of frame
   * spacing. A light whose source is a flame carries the flame's flicker
   * instead: one `step` intensity track on the flame's key grid, `I_on · A(t) /
   * Ā` inside `on` and 0 outside, whether or not `on` is given. A moving prop
   * requires explicit sample times. performShot calls this compiler after
   * collecting coupling and authored object clips, then passes the serializable
   * result through the existing shot light-motion path.
   */
  export function compilePracticalLightMotion(
    input: IAutoMovieCompilePracticalLightMotion,
  ): IAutoMovieClip {
    const clips: IAutoMovieClip[] = selectPracticalPropClips(
      input.prop,
      input.objectMotions,
    );
    const times: number[] = preparePracticalLightTimes(
      input,
      clips.length !== 0,
    );
    return compilePracticalLightClip(
      input,
      times,
      samplePracticalPropWorlds(input.prop, clips, times),
    );
  }

  /**
   * Read the material at an in-shot time from one admitted practical surface
   * track. The most recent key at or before the requested seconds takes
   * effect.
   */
  export function samplePracticalSurfaceTrackMaterial(
    track: IAutoMoviePracticalSurfaceTrack,
    seconds: number,
  ): string {
    let lower: number = 0;
    let upper: number = track.keys.length;
    while (lower < upper) {
      const middle: number = lower + Math.floor((upper - lower) / 2);
      if (track.keys[middle]!.time <= seconds) lower = middle + 1;
      else upper = middle;
    }
    return track.keys[lower - 1]!.material;
  }

  /** Sample a practical surface material at a shot-local instant. */
  export function samplePracticalSurfaceMaterial(
    shot: Pick<IAutoMovieShot, "duration" | "practicalSurfaces">,
    node: string,
    part: string,
    time: number,
  ): string | undefined {
    if (time < 0 || time >= shot.duration) return undefined;
    const track: IAutoMoviePracticalSurfaceTrack | undefined =
      shot.practicalSurfaces?.find(
        (entry: IAutoMoviePracticalSurfaceTrack): boolean =>
          entry.node === node && entry.part === part,
      );
    if (track === undefined) return undefined;

    return samplePracticalSurfaceTrackMaterial(track, time);
  }

  /**
   * Index of the key in force at shot-local `seconds` on one admitted surface
   * graphic track: the last key whose time is at or before `seconds`, so a key
   * takes effect at its exact time and holds until the next key.
   *
   * The result depends on `seconds` alone, so a seek, a reverse seek and a
   * sequential run read the same key. Admission opens every track at zero, so a
   * key exists at every in-shot time; a time before zero throws a
   * `RangeError`.
   */
  export function sampleSurfaceGraphicKey(
    track: IAutoMovieSurfaceGraphicTrack,
    seconds: number,
  ): number {
    if (seconds < 0)
      throw new RangeError(
        `Surface graphic "${track.node}/${track.surface}" cannot be sampled at ${seconds} s`,
      );

    // Upper-bound search for the first key strictly after the sample.
    let lower: number = 0;
    let upper: number = track.keys.length;
    while (lower < upper) {
      const middle: number = lower + Math.floor((upper - lower) / 2);
      if (track.keys[middle]!.time <= seconds) lower = middle + 1;
      else upper = middle;
    }
    return lower - 1;
  }
}
