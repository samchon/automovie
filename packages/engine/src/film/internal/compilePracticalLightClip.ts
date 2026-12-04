import type {
  IAutoMovieClip,
  IAutoMovieCompilePracticalLightMotion,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineBeat } from "../AutoMovieEngineBeat";
import { EMITTER_FORWARD } from "../../internal/shot-practicals/EMITTER_FORWARD";
import { SPOT_FORWARD } from "../../internal/shot-practicals/SPOT_FORWARD";
import { practicalTrack } from "../../internal/shot-practicals/practicalTrack";
import type { preparePracticalPropMotion } from "./preparePracticalPropMotion";

/** Bake one emitter against the prop's admitted world motion. */
export function compilePracticalLightClip(
  input: Omit<IAutoMovieCompilePracticalLightMotion, "prop" | "objectMotions">,
  prepareMotion: () => preparePracticalPropMotion.IMotion,
): IAutoMovieClip {
  const { id, duration, light, emitter, on }: typeof input = input;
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

  const motion: preparePracticalPropMotion.IMotion = prepareMotion();
  if (motion.moving && !input.sampleTimes?.length)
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
      AutoMovieEngineMath.rotationBetween(SPOT_FORWARD, EMITTER_FORWARD),
    );
  const worldAt: (time: number) => IAutoMovieTransform = motion.prepareWorld();
  const positions: number[] = [];
  const rotations: number[] = [];
  for (const time of times) {
    const world: IAutoMovieTransform = worldAt(time);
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
              AutoMovieEngineMath.rotationBetween(forward, scaled),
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
  return { id, name: null, duration, loop: "none", tracks };
}
