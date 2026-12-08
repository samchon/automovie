import type {
  IAutoMovieMotionHumanFormation,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A place in the formation's own frame moved into the world by a frame's
 * origin and heading: lateral to the frame's right, depth to its rear.
 *
 * @param origin The frame at a second.
 * @param place The lateral and depth offsets, metres.
 * @returns The floor point, world metres.
 */
export function place(
  origin: IAutoMovieMotionHumanFormation.IPlaceOrigin,
  place: IAutoMovieMotionHumanFormation.IPlacePlace,
): IAutoMovieVector3 {
  // The frame's lateral axis is its right, `(-cos h, 0, sin h)`, and its
  // depth runs to the rear, `-(sin h, 0, cos h)`, which is the engine's
  // `formationSlotPosition` placing the block with its facing turned about,
  // so a population designed from the same block stands on the same slots.
  const radians: number = (origin.heading * Math.PI) / 180;
  const sine: number = Math.sin(radians);
  const cosine: number = Math.cos(radians);
  return {
    x: origin.at.x - place.lateral * cosine - place.depth * sine,
    y: origin.at.y,
    z: origin.at.z + place.lateral * sine - place.depth * cosine,
  };
}
