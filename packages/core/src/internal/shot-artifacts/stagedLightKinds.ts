import type { IAutoMovieLight, IAutoMovieScene } from "@automovie/interface";

/**
 * Index scene lights by their authored kind for the light channel gate.
 * Duplicate ids use last map assignment; scene admission owns uniqueness.
 */
export function stagedLightKinds(
  scene: IAutoMovieScene,
): ReadonlyMap<string, IAutoMovieLight["type"]> {
  return new Map(
    scene.lights.map(
      (light: IAutoMovieLight): [string, IAutoMovieLight["type"]] => [
        light.id,
        light.type,
      ],
    ),
  );
}
