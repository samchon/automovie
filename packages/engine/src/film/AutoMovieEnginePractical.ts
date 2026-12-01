import {
  IAutoMovieClip,
  IAutoMovieQuaternion,
  IAutoMovieShot,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieTrack,
} from "@automovie/interface";
import type {
  IAutoMovieCompilePracticalLightMotion,
  IAutoMoviePracticalSurfaceTrack,
  IAutoMovieSurfaceGraphicTrack,
} from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { EMITTER_FORWARD } from "./internal/EMITTER_FORWARD";
import { SPOT_FORWARD } from "./internal/SPOT_FORWARD";
import { frame } from "./internal/frame";
import { practicalPropWorld } from "./internal/practicalPropWorld";
import { practicalTrack } from "./internal/practicalTrack";
import { seconds } from "./internal/seconds";
import { AutoMovieEngineBeat } from "./AutoMovieEngineBeat";

/** Compile practical lights and sample practical surface materials. */
export namespace AutoMovieEnginePractical {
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
    const {
      id,
      duration,
      light,
      prop,
      emitter,
      objectMotions,
      on,
    }: typeof input = input;
    if (light.type !== "point" && light.type !== "spot")
      throw new Error("a practical light must be a point or spot");
    if (duration <= 0)
      throw new Error("practical light duration must be positive");
    if (light.intensity < 0)
      throw new Error("practical light intensity must be nonnegative");
    if (
      on !== undefined &&
      (0 > on.start || on.start >= on.end || on.end > duration)
    )
      throw new Error(
        "practical light interval must satisfy 0 <= start < end <= duration",
      );

    const propClips: IAutoMovieClip[] = (objectMotions ?? []).filter(
      (clip: IAutoMovieClip): boolean =>
        clip.tracks.some(
          (track: IAutoMovieTrack): boolean =>
            track.channel.kind === "node" &&
            track.channel.node === prop.id &&
            track.channel.path !== "weights",
        ),
    );
    if (propClips.length > 0 && !input.sampleTimes?.length)
      throw new Error(
        "practical light sample times are required for a moving prop",
      );

    const times: number[] = [
      ...new Set([
        0,
        duration,
        ...(input.sampleTimes ?? []),
        ...(on === undefined ? [] : [on.start, on.end]),
      ]),
    ];
    if (times.some((time: number): boolean => 0 > time || time > duration))
      throw new Error("practical light sample times must lie in [0, duration]");
    times.sort((a: number, b: number): number => a - b);

    // Preserve emitter roll while adapting spot forward. Positive scale can tilt the beam.
    const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      emitter.frame.rotation,
      EMITTER_FORWARD,
    );
    const emitterRotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.multiply(
        emitter.frame.rotation,
        AutoMovieEngineKinematics.aimRotation(SPOT_FORWARD, EMITTER_FORWARD),
      );
    const positions: number[] = [];
    const rotations: number[] = [];
    for (const time of times) {
      const world: IAutoMovieTransform = practicalPropWorld(
        prop,
        propClips,
        time,
      );
      const position: IAutoMovieVector3 = AutoMovieEngineBeat.placeTransformedPoint(
        world,
        emitter.frame.translation,
      );
      positions.push(position.x, position.y, position.z);
      if (light.type === "spot") {
        const scaled: IAutoMovieVector3 = {
          x: forward.x * world.scale.x,
          y: forward.y * world.scale.y,
          z: forward.z * world.scale.z,
        };
        const rotation: IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              world.rotation,
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineKinematics.aimRotation(forward, scaled),
                emitterRotation,
              ),
            ),
          );
        rotations.push(rotation.x, rotation.y, rotation.z, rotation.w);
      }
    }

    const tracks: IAutoMovieTrack[] = [
      practicalTrack(light.id, "position", times, positions, "linear"),
    ];
    if (light.type === "spot")
      tracks.push(
        practicalTrack(light.id, "rotation", times, rotations, "linear"),
      );
    if (input.flicker !== undefined) {
      // The flame's own grid carries the flicker and the switching together.
      const { times: keys, areas, inside, mean } = input.flicker;
      tracks.push(
        practicalTrack(
          light.id,
          "intensity",
          keys,
          areas.map((area: number, index: number): number =>
            inside[index] ? (light.intensity * area) / mean : 0,
          ),
          "step",
        ),
      );
    } else if (on !== undefined) {
      const { start, end }: typeof on = on;
      tracks.push(
        practicalTrack(
          light.id,
          "intensity",
          start === 0 ? [0, end] : [0, start, end],
          start === 0 ? [light.intensity, 0] : [0, light.intensity, 0],
          "step",
        ),
      );
    }
    return { id, name: null, duration, loop: false, tracks };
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
