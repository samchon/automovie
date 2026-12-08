import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRockerHeight } from "./IRockerHeight";

/**
 * Maps a foot rocker's rotation angle to the height of a sole point and back.
 *
 * Angles are in degrees from the entry rotation.
 */
export function rockerHeight(
  rotation: IAutoMovieQuaternion,
  { y, z }: IAutoMovieVector3,
): IRockerHeight {
  const cosine: number = AutoMovieEngineQuaternion.rotateVector(rotation, {
    x: 0,
    y,
    z,
  }).y;
  const sine: number = AutoMovieEngineQuaternion.rotateVector(rotation, {
    x: 0,
    y: -z,
    z: y,
  }).y;
  const radius: number = Math.hypot(sine, cosine);
  // Measure the inverse from the entry root, including falling heights
  // whose slope is negative (the toe lies forward of the rocker).
  const forward: number = sine < 0 ? -1 : 1;
  const phase: number = Math.asin(Math.max(-1, Math.min(1, cosine / radius)));
  return {
    sine,
    cosine,
    at: (angle: number): number => {
      const radians: number = (angle * Math.PI) / 180;
      return sine * Math.sin(radians) + cosine * Math.cos(radians);
    },
    angle: (height: number): number =>
      (forward *
        (Math.asin(Math.max(-1, Math.min(1, height / radius))) - phase) * 180) /
        Math.PI,
  };
}
