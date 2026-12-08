import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import type { AutoMovieEngineMotionPlantedSpring } from "../../motion/AutoMovieEngineMotionPlantedSpring";
import { PLANTED_SPRING_STEP } from "./PLANTED_SPRING_STEP";
import { advance } from "./advance";
import { release } from "./release";

/**
 * Prepare Linthorne's flexible-pole model once, from plant through recoil.
 */
export function plantedSpringPrepare(props: AutoMovieEngineMotionPlantedSpring.IProps): AutoMovieEngineMotionPlantedSpring.Outcome {
  const { radius, velocity, mass, buckling, stiffness, gravity, upright } = props;
  const length: number = Math.hypot(radius.forward, radius.up);
  if (radius.up <= 0 || mass <= 0 || buckling <= 0 || stiffness <= 0 || gravity < 0)
    return { success: false, reason: "the plant needs an elevated end and positive mass, load and stiffness" };

  const speed: number = Math.hypot(velocity.forward, velocity.up);
  const along: number =
    (velocity.forward * radius.forward + velocity.up * radius.up) / length;
  const kinetic: number = 0.5 * mass * speed * speed;
  const lost: number = speed === 0
    ? 0
    : Math.min(
        0.5 * mass * along * along,
        (buckling * buckling / (2 * stiffness)) * (along / speed) ** 2,
      );
  const kept: number = kinetic === 0
    ? 0
    : Math.sqrt(Math.max(0, 1 - lost / kinetic));
  let now: AutoMovieEngineMotionPlantedSpring.ISample = {
    time: 0,
    position: { ...radius },
    velocity: { forward: velocity.forward * kept, up: velocity.up * kept },
    acceleration: { forward: 0, up: 0 },
  };
  const samples: AutoMovieEngineMotionPlantedSpring.ISample[] = [];
  // Only this contact is integrated. Refuse if it persists for three seconds.
  for (let k: number = 1; k <= 300; ++k) {
    const chord: number = Math.hypot(now.position.forward, now.position.up);
    if (chord === 0)
      return { success: false, reason: "the moving end reaches the pivot" };
    const outward: number =
      (buckling / mass) * (1 + 0.6 * Math.max(0, (length - chord) / length));
    now.acceleration = {
      forward: outward * (now.position.forward / chord),
      up: outward * (now.position.up / chord) - gravity,
    };
    samples.push(now);
    const next: AutoMovieEngineMotionPlantedSpring.ISample = advance(
      now,
      k * PLANTED_SPRING_STEP,
    );
    const reached: number = Math.hypot(next.position.forward, next.position.up);
    if (reached >= length) {
      if (k === 1)
        return { success: false, reason: "the plant carries the moving end away from the pivot" };
      const released: AutoMovieEngineMotionPlantedSpring.ISample = release(
        now,
        next,
        length,
        chord,
      );
      if (released.position.up <= 0)
        return { success: false, reason: "the moving end falls to the pivot's height" };
      samples.push(released);
      const segment: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareSegment(
        samples.length,
        (i: number): number => samples[i]!.time,
        "next",
      );
      return {
        success: true,
        value: {
          length,
          samples,
          end: released.time,
          at: (t: number): AutoMovieEngineMotionPlantedSpring.ISample =>
            t <= 0
              ? samples[0]!
              : t >= released.time
                ? released
                : advance(samples[segment(t)]!, t),
        },
      };
    }
    if (next.position.up <= 0)
      return { success: false, reason: "the moving end falls to the pivot's height" };
    const angle: number = Math.atan2(next.position.forward, next.position.up);
    const turning: number =
      next.position.up * next.velocity.forward - next.position.forward * next.velocity.up;
    if (turning <= 0 && angle < upright)
      return { success: false, reason: "the loaded strut turns back before reaching its outgoing angle" };
    now = next;
  }
  return {
    success: false,
    reason: "the strut has not recoiled after three seconds",
  };
}
