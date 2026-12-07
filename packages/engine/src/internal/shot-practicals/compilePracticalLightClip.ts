import type {
  IAutoMovieClip,
  IAutoMovieCompilePracticalLightMotion,
  IAutoMovieQuaternion,
  IAutoMovieTrack,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeTransformedPoint } from "../film-shared/placeTransformedPoint";
import { multiply } from "../rotation/quaternion/multiply";
import { normalize } from "../rotation/quaternion/normalize";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import { EMITTER_FORWARD } from "./EMITTER_FORWARD";
import { SPOT_FORWARD } from "./SPOT_FORWARD";
import { practicalTrack } from "./practicalTrack";

/**
 * Bake one admitted emitter at its prepared seconds against the prop's world
 * transform at each of them.
 *
 * @param input The admitted binding without its prop and object clips.
 * @param times The ascending bake seconds `preparePracticalLightTimes` admits.
 * @param worlds The prop's world transform at each of `times`, by index.
 * @returns The light clip: linear position and spot rotation tracks on
 *   `times`, and a step intensity track for a flicker or an `on` interval.
 */
export function compilePracticalLightClip(
  input: Omit<IAutoMovieCompilePracticalLightMotion, "prop" | "objectMotions">,
  times: readonly number[],
  worlds: readonly IAutoMovieTransform[],
): IAutoMovieClip {
  const { id, duration, light, emitter, on }: typeof input = input;
  // Preserve emitter roll while adapting spot forward. Positive scale can tilt the beam.
  const forward: IAutoMovieVector3 = rotateVector(
    emitter.frame.rotation,
    EMITTER_FORWARD,
  );
  const emitterRotation: IAutoMovieQuaternion =
    multiply(
      emitter.frame.rotation,
      shortestArcBetween(SPOT_FORWARD, EMITTER_FORWARD),
    );
  const positions: number[] = [];
  const rotations: number[] = [];
  for (const world of worlds) {
    const position: IAutoMovieVector3 = placeTransformedPoint(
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
        normalize(
          multiply(
            world.rotation,
            multiply(
              shortestArcBetween(forward, scaled),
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
