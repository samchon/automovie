import { AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMovieMotionLegged,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

// AutoMovie 613b6b9219, prepareLeggedPosture-operations/prepareShakes.ts
// and its quarter-cycle test. The raised cosine seals both edges at zero
// displacement and angular velocity. Explicit axes name local coordinates.
export function prepareLeggedShakes(
  shakes: readonly IAutoMovieMotionLegged.IPoseShake[],
  id: string,
  twist: IAutoMovieVector3,
) {
  const waves = shakes.filter((shake) => shake.links.includes(id)).map(
    (shake) => ({
      start: shake.start,
      end: shake.end,
      amplitude: shake.amplitude,
      frequency: 2 * Math.PI * shake.rate,
      phase: Math.PI * shake.links.indexOf(id) / shake.links.length,
      turn: Q.prepareAxisAngle(
        shake.axis ? { x: 0, y: 0, z: 0, [shake.axis]: 1 } : twist,
      ),
    }),
  );
  if (!waves.length) return undefined;
  return (t: number, base: IAutoMovieQuaternion): IAutoMovieQuaternion => {
    let rotation: IAutoMovieQuaternion = base;
    for (const wave of waves) if (t > wave.start && t < wave.end) {
      const dt: number = t - wave.start;
      const weight: number = Math.sin(Math.PI * (dt / (wave.end - wave.start))) **
        2;
      rotation =
        Q.multiply(rotation, wave.turn(wave.amplitude * weight * Math.sin(wave.frequency * dt - wave.phase)));
    }
    return rotation;
  };
}
