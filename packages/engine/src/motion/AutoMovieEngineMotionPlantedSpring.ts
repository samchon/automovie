import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";

/** The finite compression and recoil of a strut pivoting about a fixed point. */
export namespace AutoMovieEngineMotionPlantedSpring {
  /** The step Linthorne used for the flexible-pole model, in seconds. */
  export const STEP: number = 0.01;

  /** A vector in the vertical plane through the pivot. */
  export interface IPlane {
    forward: number;
    up: number;
  }

  /** The point mass and compressive strut at first contact. */
  export interface IProps {
    /** The moving end relative to the pivot, metres. Its length is unloaded. */
    radius: IPlane;
    /** The moving end's incoming velocity, metres per second. */
    velocity: IPlane;
    /** Point mass, kilograms. */
    mass: number;
    /** Compressive load at buckling, newtons. */
    buckling: number;
    /** Stiffness of the moving body's plant absorption, newtons per metre. */
    stiffness: number;
    /** Downward acceleration, metres per second squared. */
    gravity: number;
    /** Minimum angle from upright on the outgoing side before turning back. */
    upright: number;
  }

  /** The moving end's state on the clock starting at first contact. */
  export interface ISample {
    time: number;
    position: IPlane;
    velocity: IPlane;
    acceleration: IPlane;
  }

  /** The prepared compression history through the release key. */
  export interface ISwing {
    /** The unloaded chord length, metres. */
    length: number;
    /** The integration keys, including the substep release. */
    samples: readonly ISample[];
    /** Seconds from first contact to release. */
    end: number;
    /** The state clamped to the prepared contact window. */
    at(t: number): ISample;
  }

  /** A prepared recoil or the reason the model could not reach one. */
  export type Outcome = ISuccess | IFailure;

  /** The strut recovered its unloaded chord while still above the pivot. */
  export interface ISuccess {
    success: true;
    value: ISwing;
  }

  /** The request did not produce a complete compressive response. */
  export interface IFailure {
    success: false;
    reason: string;
  }

  /**
   * Prepare Linthorne's flexible-pole model once, from plant through recoil.
   *
   * Equations 1–3 give the plant loss and the compressive force. As in the
   * paper's Results section, each interval uses constant acceleration from
   * its opening state. On the last interval the same trajectory supplies
   * the position and velocity where the chord recovers its unloaded length.
   * https://doi.org/10.1046/j.1460-2687.2000.00058.x
   */
  export function prepare(props: IProps): Outcome {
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
    let now: ISample = {
      time: 0,
      position: { ...radius },
      velocity: { forward: velocity.forward * kept, up: velocity.up * kept },
      acceleration: { forward: 0, up: 0 },
    };
    const samples: ISample[] = [];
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
      const next: ISample = advance(now, k * STEP);
      const reached: number = Math.hypot(
        next.position.forward,
        next.position.up,
      );
      if (reached >= length) {
        if (k === 1)
          return { success: false, reason: "the plant carries the moving end away from the pivot" };
        const released: ISample = release(now, next, length, chord);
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
            at: (t: number): ISample =>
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

  /** Read a single step's uniformly accelerated path. */
  function advance(from: ISample, time: number): ISample {
    const t: number = time - from.time;
    const halfSquare: number = 0.5 * t * t;
    const { position, velocity, acceleration } = from;
    return {
      time,
      position: {
        forward: position.forward + velocity.forward * t + acceleration.forward * halfSquare,
        up: position.up + velocity.up * t + acceleration.up * halfSquare,
      },
      velocity: {
        forward: velocity.forward + acceleration.forward * t,
        up: velocity.up + acceleration.up * t,
      },
      acceleration,
    };
  }

  /** Square the quadratic step's radius and solve for the unloaded length. */
  function release(from: ISample, to: ISample, length: number, chord: number): ISample {
    const h: number = to.time - from.time;
    const x: number = from.position.forward;
    const y: number = from.position.up;
    const dx: number = from.velocity.forward * h;
    const dy: number = from.velocity.up * h;
    const ax: number = 0.5 * from.acceleration.forward * h * h;
    const ay: number = 0.5 * from.acceleration.up * h * h;
    const roots: number[] = AutoMovieEngineMath.polynomialUnitRoots([
      (chord - length) * (chord + length),
      2 * (x * dx + y * dy),
      dx * dx + dy * dy + 2 * (x * ax + y * ay),
      2 * (dx * ax + dy * ay),
      ax * ax + ay * ay,
    ]);
    // The caller supplies a bracket. At a root rounded onto its end, use that key.
    return roots.length === 0 ? to : advance(from, from.time + h * roots[0]!);
  }
}
