import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/** Orient mating frames along the shared exterior axle axis, model +X. */
export function wheelServiceAxleFrame(
  axial: number,
  centre: number,
): IAutoMovieTransform {
  const frame: IAutoMovieTransform = AutoMovieArchetypeFrame.facing(
    { x: axial, y: centre, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
  );
  const zero = (n: number): number => (n === 0 ? 0 : n);
  return {
    translation: {
      x: zero(frame.translation.x),
      y: zero(frame.translation.y),
      z: zero(frame.translation.z),
    },
    rotation: {
      x: zero(frame.rotation.x),
      y: zero(frame.rotation.y),
      z: zero(frame.rotation.z),
      w: zero(frame.rotation.w),
    },
    scale: {
      x: zero(frame.scale.x),
      y: zero(frame.scale.y),
      z: zero(frame.scale.z),
    },
  };
}
