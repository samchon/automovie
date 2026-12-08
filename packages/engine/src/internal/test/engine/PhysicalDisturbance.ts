import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalRecoveryPolicy,
  IAutoMoviePhysicalRecoveryState,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieEnginePhysicalBalance,
  AutoMovieEnginePhysicalStanceBalance,
  AutoMovieEnginePhysicalStanceSupport,
  AutoMovieEnginePhysicalStanceSwing,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "../../../index";
import { PhysicalSupportFixtures } from "./PhysicalSupportFixtures";

/** A record's step rate, per second (`createPhysicalBalanceInput`). */
const RATE: number = 120;

/**
 * How long the push lasts, seconds: a rectangular force at the root through the
 * centre of mass (Yin, Loken and van de Panne 2007, Section 7; Stephens 2011,
 * Figure 4.5).
 */
const PUSH_SECONDS: number = 0.1;

/** The steps a subject's targets cover: one, as nothing here simulates. */
const BUDGET: number = 1;

/**
 * Pushing a standing body against bounds stated from its own inverted
 * pendulum, shared by the disturbance-recovery tests.
 *
 * Every push is stated from the body itself. With omega = sqrt(g / h) for the
 * standing centre-of-mass height h:
 *
 * - In place: a push below m omega (b - margin), b the distance from the centre
 *   of mass to the supports' edge along the push, keeps the extrapolated centre
 *   of mass within the base of support (Hof, Gazendam and Sinke 2005, Eqs. 5,
 *   8); held at the edge through the whole pulse the centre of pressure absorbs
 *   at most m omega b (omega T) / (1 - e^(-omega T)), T the pulse, which no
 *   controller exceeds without a step or the hip.
 * - One step: the leading limb steps after the reaction, its unloading ramp
 *   (`AutoMovieEnginePhysicalStanceBalance.FADE`) and its quickest swing to its
 *   reach l, T in all (Khadiv et al. 2017, Section III-B), while the remaining
 *   supports hold the centre of pressure at their edge p. The capture point
 *   there grows as p
 *
 *   - (xi - p) e^(omega T) (Hof et al. 2005, Eq. 3), so a push is capturable while
 *       that stays within the leading limb's reach l.
 * - Any steps: repeated steps of reach l every T capture at most l e^(-omega T) /
 *   (1 - e^(-omega T)) beyond the edge (Koolen et al., Eq. 26). The pushes are
 *   half the in-place bound, the middle of the one-step window and one and a
 *   half times the any-step bound, forward or sideways (Yin, Loken and van de
 *   Panne 2007, Section 7.2). Sideways the same bounds leave the canonical
 *   Human no one-step window: its trailing foot holds the centre of pressure a
 *   stance width away from the stepping one.
 */
export namespace PhysicalDisturbance {
  /** A standing body ready to be pushed. */
  export interface ISubject {
    /** The body's profile. */
    profile: IAutoMoviePhysicalProfile;
    /** Its standing targets, world metres. */
    targets: Record<string, IAutoMovieRigidTransform>;
    /** A fresh simulation body over one step. */
    body: () => IAutoMoviePhysicalSimulationInput.IBody;
    /** Its recovery policy, its support limbs with it, read once. */
    policy: IAutoMoviePhysicalRecoveryPolicy;
  }

  /** The impulses that bound each outcome, newton seconds. */
  export interface IPushes {
    /** The largest push the stance absorbs in place. */
    place: number;
    /** The largest push one leading-limb step captures. */
    step: number;
    /** The largest push any number of steps captures. */
    any: number;
  }

  /** A push's outcome. */
  export type Outcome = "sustained" | "recover" | "fall";

  /** A push's direction: forward along +z or sideways along +x. */
  export type Axis = "x" | "z";

  /** The four-support primitive at rest on its supports. */
  export function planted(
    profile: IAutoMoviePhysicalProfile,
    declared?: Readonly<Record<string, readonly string[]>>,
  ): ISubject {
    function body(): IAutoMoviePhysicalSimulationInput.IBody {
      return PhysicalSupportFixtures.body(profile, BUDGET / RATE, declared);
    }
    return {
      profile,
      targets: Object.fromEntries(
        profile.segments.map(
          (
            segment: IAutoMoviePhysicalSegment,
          ): [string, IAutoMovieRigidTransform] => [
            segment.bone,
            structuredClone(segment.neutral),
          ],
        ),
      ),
      body,
      policy: body().balance!,
    };
  }

  /** The impulse each outcome is checked with along an axis. */
  export function impulse(
    subject: ISubject,
    name: Outcome,
    axis: Axis,
  ): number {
    const pushes: IPushes = bounds(subject, axis);
    return name === "sustained"
      ? pushes.place / 2
      : name === "recover"
        ? (pushes.place + pushes.step) / 2
        : 1.5 * pushes.any;
  }

  /** The standing pendulum's rate, sqrt(g / h), per second. */
  export function omegaOf(subject: ISubject): number {
    return Math.sqrt(9.81 / centerOf(subject.profile, subject.targets).y);
  }

  /**
   * State each outcome's bound for a push along an axis from the body's own
   * pendulum, with the controller's own step time (`timing`). The linear
   * inverted pendulum is integrated through the 0.1 s pulse under the
   * centre-of-pressure law clamped to the support polygon
   * (`AutoMovieEnginePhysicalStanceSupport.polygon`, `.GAIN`):
   *
   * - In place: the largest pulse whose capture point stays on the polygon (Hof
   *   et al. 2005, Eqs. 7-8);
   * - One step: the capture point at the trigger, two steps after the pulse,
   *   within the reach's e^(-omega T) of the remaining supports' edge (Koolen
   *   et al., Eq. 25);
   * - Any steps: Koolen et al., Eq. 26 with that T.
   */
  export function bounds(subject: ISubject, axis: Axis): IPushes {
    return window(subject, axis, timing(subject));
  }

  /**
   * The body's pendulum along an axis: its mass, omega, the standing centre of
   * mass's coordinate, the support polygon's edges either way, the remaining
   * supports' far edge when the leading limb steps, and the reach.
   */
  export function pendulum(
    subject: ISubject,
    axis: Axis,
  ): {
    mass: number;
    omega: number;
    from: number;
    low: number;
    high: number;
    rest: number;
    reach: number;
  } {
    const policy = subject.policy;
    const limbs = policy.pattern.limbs;
    const center: IAutoMovieVector3 = centerOf(
      subject.profile,
      subject.targets,
    );
    function along(sign: number): IAutoMovieVector3 {
      return {
        x: axis === "x" ? sign : 0,
        y: 0,
        z: axis === "z" ? sign : 0,
      };
    }
    const polygon: IAutoMovieVector3[] =
      AutoMovieEnginePhysicalStanceSupport.preparePolygon(
        subject.profile,
        limbs,
        0,
      )(subject.targets);
    const reach = AutoMovieEnginePhysicalStanceSwing.prepareReach(polygon);
    const from: number = center[axis];
    const middles = limbs.map((limb) => {
      const at: number[] = AutoMovieEnginePhysicalStanceSupport.preparePolygon(
        subject.profile,
        [limb],
        0,
      )(subject.targets).map((point: IAutoMovieVector3): number => point[axis]);
      return { limb, middle: (Math.min(...at) + Math.max(...at)) / 2 };
    });
    const lead = middles.reduce((a, b) => (b.middle > a.middle ? b : a));
    return {
      mass: subject.profile.mass,
      omega: omegaOf(subject),
      from,
      high:
        from +
        reach(
          { ...center, y: 0 },
          along(1),
        ),
      low:
        from -
        reach(
          { ...center, y: 0 },
          along(-1),
        ),
      rest: Math.max(
        ...AutoMovieEnginePhysicalStanceSupport.preparePolygon(
          subject.profile,
          limbs.filter((limb) => limb !== lead.limb),
          0,
        )(subject.targets).map(
          (point: IAutoMovieVector3): number => point[axis],
        ),
      ),
      reach: policy.maximumStep,
    };
  }

  /** The bounds for a push along an axis with a given step time, seconds. */
  export function window(subject: ISubject, axis: Axis, time: number): IPushes {
    const { mass, omega, from, low, high, rest, reach } = pendulum(
      subject,
      axis,
    );
    // The pendulum through the pulse and on to the trigger, the centre of
    // pressure following the law within [low, high]: the capture point's
    // peak and its value at the trigger.
    function run(impulse: number): { peak: number; trigger: number } {
      const dt: number = 1 / 1200;
      const force: number = impulse / PUSH_SECONDS;
      let x: number = from;
      let v: number = 0;
      let peak: number = from;
      const until: number = PUSH_SECONDS + 2 / RATE;
      for (let t: number = 0; t < until; t += dt) {
        const xi: number = x + v / omega;
        const u: number = Math.max(
          low,
          Math.min(
            high,
            xi + AutoMovieEnginePhysicalStanceBalance.GAIN * (xi - from),
          ),
        );
        const a: number =
          omega * omega * (x - u) + (t < PUSH_SECONDS ? force / mass : 0);
        v += a * dt;
        x += v * dt;
        peak = Math.max(peak, x + v / omega);
      }
      return { peak, trigger: x + v / omega };
    }
    function largest(holds: (impulse: number) => boolean): number {
      let near: number = 0;
      let far: number = mass * omega * (reach + high - from) * 4;
      for (let pass: number = 0; pass < 60; pass++) {
        const middle: number = (near + far) / 2;
        if (holds(middle)) near = middle;
        else far = middle;
      }
      return near;
    }
    const decay: number = Math.exp(-omega * time);
    return {
      place: largest((impulse) => run(impulse).peak <= high),
      step: largest((impulse) => run(impulse).trigger - rest <= reach * decay),
      any: mass * omega * (high + (reach * decay) / (1 - decay) - from),
    };
  }

  /**
   * A recovery's swing phases in time order: the steps sharing one start, a
   * diagonal pair's two feet lifting together as one contact switch of the gait
   * (Chen et al. 2022, Section 2.1, Example 1).
   */
  export function phases(
    steps: IAutoMoviePhysicalRecoveryState["steps"],
  ): IAutoMoviePhysicalRecoveryState["steps"][] {
    const out: IAutoMoviePhysicalRecoveryState["steps"][] = [];
    for (const step of [...steps].sort((a, b) => a.start - b.start)) {
      const last: IAutoMoviePhysicalRecoveryState["steps"] | undefined =
        out.at(-1);
      if (last && Math.abs(last[0]!.start - step.start) <= 1e-9)
        last.push(step);
      else out.push([step]);
    }
    return out;
  }

  /**
   * The swing phases armed before the one ahead of them had resolved: one swing
   * phase at a time, so none is ever armed during another.
   */
  export function overlaps(
    steps: IAutoMoviePhysicalRecoveryState["steps"],
  ): number[] {
    const ordered: IAutoMoviePhysicalRecoveryState["steps"][] = phases(steps);
    return ordered.flatMap((phase, index: number): number[] =>
      index > 0 &&
      !ordered[index - 1]!.every(
        (step): boolean =>
          step.resolved !== undefined &&
          step.resolved.time <= phase[0]!.start + 1e-9,
      )
        ? [index]
        : [],
    );
  }

  /** How many swing phases landed: a phase lands when any of its feet does. */
  export function landed(
    steps: IAutoMoviePhysicalRecoveryState["steps"],
  ): number {
    return phases(steps).filter((phase): boolean =>
      phase.some((step): boolean => step.resolved?.status === "landed"),
    ).length;
  }

  /**
   * The controller's own step time for a full-reach step, seconds: the
   * reaction, the unloading ramp and the quickest swing the hip allows
   * (`AutoMovieEnginePhysicalStanceSwing.swingBound`), as
   * `advancePhysicalBalance` states it at the standing pose.
   */
  export function timing(subject: ISubject): number {
    const policy = subject.policy;
    const limbs = policy.pattern.limbs;
    const reach: number = policy.maximumStep;
    const heaviest: number = Math.max(
      ...limbs.map((limb): number =>
        [...new Set([...limb.chain, ...(limb.contacts ?? [])])].reduce(
          (sum: number, bone: string): number =>
            sum +
            (subject.profile.segments.find(
              (segment: IAutoMoviePhysicalSegment): boolean =>
                segment.bone === bone,
            )?.mass ?? 0),
          0,
        ),
      ),
    );
    const poses = subject.profile.segments.map(({ bone }) => {
      const at = subject.targets[bone]!;
      return { translation: () => at.position, rotation: () => at.rotation };
    });
    const leg = limbs
      .map((limb) =>
        AutoMovieEnginePhysicalStanceSwing.prepareSwingLeg(
          subject.profile,
          limb,
        )(poses),
      )
      .reduce((a, b) => (b.mass > a.mass ? b : a));
    const peak: number = Math.min(
      policy.maximumForce / heaviest - 9.81,
      AutoMovieEnginePhysicalStanceSwing.swingBound({
        effective: leg.mass,
        length: leg.length,
        torque: leg.torque,
      }),
    );
    return (
      (policy.reactionDelay ?? 0) +
      AutoMovieEnginePhysicalStanceBalance.FADE +
      AutoMovieEnginePhysicalBalance.duration(reach, 0, peak)
    );
  }

  /**
   * Whether a body keeps diverging from step to step: the capture point past
   * the support at each landing further than at the one before, as the capture
   * point beyond the any-step bound does (Koolen et al., Eq. 25); fewer than
   * two landings leave the verdict to capture alone.
   */
  export function diverging(excesses: readonly number[]): boolean {
    return excesses.every(
      (excess: number, i: number): boolean =>
        i === 0 || excess > excesses[i - 1]!,
    );
  }

  /** The mass centre of a set of segment frames, world metres. */
  export function centerOf(
    profile: IAutoMoviePhysicalProfile,
    poses: Readonly<Record<string, IAutoMovieRigidTransform>>,
  ): IAutoMovieVector3 {
    return profile.segments.reduce(
      (
        sum: IAutoMovieVector3,
        segment: IAutoMoviePhysicalSegment,
      ): IAutoMovieVector3 =>
        AutoMovieEngineVector3.add(
          sum,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              poses[segment.bone]!.position,
              AutoMovieEngineQuaternion.rotateVector(
                poses[segment.bone]!.rotation,
                segment.centerOfMass,
              ),
            ),
            segment.mass / profile.mass,
          ),
        ),
      { x: 0, y: 0, z: 0 },
    );
  }
}
