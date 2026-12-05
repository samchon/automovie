import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieMotionHumanSustainedForce } from "@automovie/interface";

/**
 * The inertial force a support's acceleration puts on its rider, as a
 * sustained force at the centre of mass.
 * Parameter subject: The rider.
 * Parameter mass: The rider's mass, kilograms.
 * Parameter acceleration: The support's acceleration at a film second, world
 * m/s².
 * Parameter start: Film seconds, start.
 * Parameter end: Film seconds, end.
 * Returns: The force, `-M a`.
 */
export function prepareInertial(
  subject: string,
  mass: number,
  acceleration: (t: number) => IAutoMovieVector3,
  start: number,
  end: number,
): IAutoMovieMotionHumanSustainedForce {
  return {
    kind: "sustained",
    subject,
    at: { type: "bone", bone: "hips", point: { x: 0, y: 0, z: 0 } },
    start: start,
    end: end,
    force: {
      type: "rule",
      read: (t: number): IAutoMovieVector3 =>
        AutoMovieEngineVector3.scale(acceleration(t), -mass),
    },
  };
}
