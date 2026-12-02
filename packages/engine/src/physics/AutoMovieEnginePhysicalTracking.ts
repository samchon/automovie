import {
  type IAutoMovieContactReceipt,
  type IAutoMoviePhysicalJointAxis,
  type IAutoMoviePhysicalSimulationInput,
  type IAutoMoviePhysicalTracking,
  type IAutoMoviePhysicalTrackingWithdrawn,
  type IAutoMoviePhysicsCache,
  type IAutoMovieQuaternion,
  type IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { type AutoMovieEngineXpbdWorld } from "./AutoMovieEngineXpbdWorld";
import {
  type IAutoMovieEnginePhysicalBinding,
} from "./IAutoMovieEnginePhysicalBinding";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";

import type { IAutoMoviePhysicalFrame } from "@automovie/interface";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieEnginePhysics } from "./AutoMovieEnginePhysics";

import type { IAutoMoviePhysicalProfile } from "@automovie/interface";
import type { IAutoMoviePhysicalSegment } from "@automovie/interface";
import type { IAutoMoviePhysicalShape } from "@automovie/interface";

/**
 * Bounded implicit PD in a joint frame. Tan, Liu & Turk (2011), stable PD,
 * motivates solving the next-step damping term rather than an explicit stiff
 * spring. Axis inertia is the caller's effective inertia in kg m². The result
 * is N m, never a pose offset; equal opposite torques act on the joint bodies.
 */
export namespace AutoMovieEnginePhysicalTracking {
  /**
   * Prepare a joint's axes, which read a torque without retaining a controller
   * state or changing inputs.
   */
  export function prepareTorque(
    axes: readonly IAutoMoviePhysicalJointAxis[],
    dt: number,
  ): (
    current: IAutoMovieQuaternion,
    target: IAutoMovieQuaternion,
    velocity: IAutoMovieVector3,
    inertia: IAutoMovieVector3,
    strength: number,
  ) => IAutoMoviePhysicalTracking.IResult {
    return (
      current: IAutoMovieQuaternion,
      target: IAutoMovieQuaternion,
      velocity: IAutoMovieVector3,
      inertia: IAutoMovieVector3,
      strength: number,
    ): IAutoMoviePhysicalTracking.IResult => {
    if (dt <= 0 || strength < 0 || strength > 1)
      throw new Error("Invalid physical tracking timestep or strength");
    const delta: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      target,
      AutoMovieEngineQuaternion.inverse(current),
    );
    const sign: number = delta.w < 0 ? -1 : 1;
    const norm: number = Math.hypot(delta.x, delta.y, delta.z);
    const scale: number =
      norm < 1e-12
        ? 2 * sign
        : (2 * Math.atan2(norm, Math.abs(delta.w)) * sign) / norm;
    const error: IAutoMovieVector3 = {
      x: delta.x * scale,
      y: delta.y * scale,
      z: delta.z * scale,
    };
    const result: IAutoMoviePhysicalTracking.IResult = {
      torque: { x: 0, y: 0, z: 0 },
      error,
      saturated: [],
    };
    for (const axis of axes) {
      const k: number = axis.stiffness * strength;
      const d: number = axis.damping * strength;
      const effective: number = inertia[axis.axis];
      if (effective <= 0) throw new Error("Invalid effective angular inertia");
      const raw: number =
        (k * error[axis.axis] - (d + k * dt) * velocity[axis.axis]) /
        (1 + (d * dt + k * dt * dt) / effective);
      const limit: number = axis.maximumTorque * strength;
      if (Math.abs(raw) > limit) result.saturated.push(axis.axis);
      result.torque[axis.axis] = Math.max(-limit, Math.min(limit, raw));
    }
    return result;
    };
  }
  /**
   * Prepare root positional PD by its step; gravity compensation is explicit in
   * the caller's acceleration.
   */
  export function prepareForce(
    dt: number,
  ): (
    error: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
    mass: number,
    stiffness: number,
    damping: number,
    maximumForce: number,
  ) => IAutoMovieVector3 {
    return (
      error: IAutoMovieVector3,
      velocity: IAutoMovieVector3,
      mass: number,
      stiffness: number,
      damping: number,
      maximumForce: number,
    ): IAutoMovieVector3 => {
    /*
     * Root positional PD with the next-step damping term solved implicitly, capped
     * at the maximum force. Gravity compensation stays explicit in the caller's
     * acceleration. The tracking facade and root external forcing share this one
     * owner, so neither imports the other.
     */
    const value: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.scale(error, stiffness),
        AutoMovieEngineVector3.scale(velocity, damping + stiffness * dt),
      ),
      1 / (1 + (damping * dt + stiffness * dt * dt) / mass),
    );
    const length: number = AutoMovieEngineVector3.length(value);
    return length > maximumForce
      ? AutoMovieEngineVector3.scale(value, maximumForce / length)
      : value;
    };
  }

  /**
   * Prepare a run's dense authored-relative joint errors at any cached film
   * second, without retaining film-sized diagnostics. Error is the shortest relative-rotation
   * distance in radians. Recovery retargets can intentionally depart from the
   * original authored hint. Saturation entries remain the most recent completed
   * step's pre-solve demand forecasts, never a claim to a native motor impulse
   * that the pinned SDK does not expose.
   */
  export function prepareSample(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    cache: IAutoMoviePhysicsCache,
    diagnostics: readonly IAutoMoviePhysicalSimulationInput.IDiagnostic[],
  ): (t: number) => IAutoMoviePhysicalSimulationInput.IDiagnostic[] {
    const bodies = input.bodies.map((body) => ({
      id: body.id,
      joints: body.profile.joints.map((joint) => ({
        id: joint.id,
        relative: AutoMovieEnginePhysics.preparePhysicalJointRelativeRotation(joint),
      })),
      targets: body.targets.map((target, index) => {
        const next = body.targets[index + 1];
        return body.profile.segments.map(({ bone }) => {
          const pose = target.segments[bone]!;
          const key = AutoMovieEngineQuaternion.prepareSlerp(pose.rotation, pose.rotation)(0);
          const between = next === undefined
            ? undefined
            : AutoMovieEngineQuaternion.prepareSlerp(pose.rotation, next.segments[bone]!.rotation);
          return { bone, position: pose.position, key, between };
        });
      }),
    }));
    const rate: number = input.rate;
    const forecasts = prepareForecasts(bodies, diagnostics);
    return (t: number): IAutoMoviePhysicalSimulationInput.IDiagnostic[] => {
    /*
     * Dense authored-relative joint errors at any cached film second, without
     * retaining film-sized diagnostics. Error is the shortest relative-rotation
     * distance in radians. Recovery retargets can intentionally depart from the
     * original authored hint. Saturation entries remain the most recent completed
     * step's pre-solve demand forecasts, never a claim to a native motor impulse
     * that the pinned SDK does not expose.
     */
    const frame: IAutoMoviePhysicalFrame = cache.at(t);
    const sample: number = t * rate;
    const before: number = Math.floor(sample);
    const after: number = Math.ceil(sample);
    const u: number = sample - before;
    const forecast = forecasts(before / rate);
    const result: IAutoMoviePhysicalSimulationInput.IDiagnostic[] = [];
    for (const [bodyPlace, body] of bodies.entries()) {
      const goals: Record<string, IAutoMovieRigidTransform> = Object.fromEntries(
        body.targets[before]!.map(
          (segment): [string, IAutoMovieRigidTransform] => [
            segment.bone,
            {
              position: segment.position,
              rotation: before === after ? segment.key : segment.between!(u),
            },
          ],
        ),
      );
      for (const [jointPlace, joint] of body.joints.entries()) {
        const delta: IAutoMovieRigidTransform["rotation"] =
          AutoMovieEngineQuaternion.multiply(
            joint.relative(goals),
            AutoMovieEngineQuaternion.inverse(
              joint.relative(frame.bodies[body.id]!),
            ),
          );
        const error: number =
          2 *
          Math.atan2(Math.hypot(delta.x, delta.y, delta.z), Math.abs(delta.w));
        const saturated = forecast?.[bodyPlace]?.[jointPlace] ?? [];
        result.push({
          time: t,
          body: body.id,
          joint: joint.id,
          error,
          saturated: [...saturated],
        });
      }
    }
    return result;
    };
  }

  /**
   * Whether a body's default tracking is withdrawn at one tick.
   *
   * Tracking is withdrawn only when the effective body strength is zero and no
   * explicit per-joint protective strength stays positive; an explicit joint
   * keeps its own motor and therefore keeps the body under tracking.
   */
  export function withdrawn(
    target: IAutoMoviePhysicalTrackingWithdrawn.ITarget,
  ): boolean {
    /*
     * Whether a body's default tracking is withdrawn at one tick.
     *
     * Tracking is withdrawn only when the effective body strength is zero and no
     * explicit per-joint protective strength stays positive; an explicit joint
     * keeps its own motor and therefore keeps the body under tracking.
     */
    return (
      target.strength === 0 &&
      !Object.values(target.jointStrength ?? {}).some(
        (strength: number): boolean => strength > 0,
      )
    );
  }

  /**
   * Prepare a body's declared contact-triggered withdrawal, resolved from causal
   * solver samples. Keep joint overrides for protective effort, and return the
   * transition for the checkpoint-owned state. Geometric, future and
   * zero-impulse observations cannot trigger release.
   */
  export function prepareSampleTarget(
    body: IAutoMoviePhysicalSimulationInput.IBody,
  ): (
    target: IAutoMoviePhysicalSimulationInput.ITarget,
    contacts: readonly IAutoMovieContactReceipt[],
    t: number,
    released: boolean,
  ) => ISampledTarget {
    const declared: IAutoMoviePhysicalSimulationInput.IBody["releaseOnContact"] =
      body.releaseOnContact;
    if (declared === undefined || body.mode.kind === "kinematic")
      return (
        target: IAutoMoviePhysicalSimulationInput.ITarget,
        _: readonly IAutoMovieContactReceipt[],
        __: number,
        released: boolean,
      ): ISampledTarget => ({ target, released });
    // A hoisted function declaration does not see the narrowing above.
    const policy: NonNullable<
      IAutoMoviePhysicalSimulationInput.IBody["releaseOnContact"]
    > = declared;
    function matches(
      own: IAutoMovieContactReceipt["a"],
      other: IAutoMovieContactReceipt["a"],
    ): boolean {
      return (
        own.body === body.id &&
        policy.shapes.includes(own.shape) &&
        other.body === policy.otherBody &&
        policy.otherShapes.includes(other.shape)
      );
    }
    return (
      target: IAutoMoviePhysicalSimulationInput.ITarget,
      contacts: readonly IAutoMovieContactReceipt[],
      t: number,
      before: boolean,
    ): ISampledTarget => {
      const released: boolean =
        before ||
        (t >= policy.start &&
        contacts.some(
          (receipt: IAutoMovieContactReceipt): boolean =>
            receipt.source === "solver" &&
            (matches(receipt.a, receipt.b) || matches(receipt.b, receipt.a)) &&
            (receipt.samples
              ? receipt.samples.some(
                  (
                    sample: NonNullable<
                      IAutoMovieContactReceipt["samples"]
                    >[number],
                  ): boolean =>
                    sample.start <= t &&
                    sample.start >= policy.start &&
                    sample.start <= policy.end &&
                    sample.impulse > 0 &&
                    (sample.appliedImpulse?.[
                      receipt.a.body === body.id ? "a" : "b"
                    ] ?? sample.impulse) > 0 &&
                    sample.separation <= 0,
                )
              : receipt.start <= t &&
                receipt.start >= policy.start &&
                receipt.start <= policy.end &&
                (receipt.impulse ?? 0) > 0 &&
                receipt.separation <= 0),
        ));
      return {
        target: released
          ? {
              ...target,
              dynamicSegments: undefined,
              strength: 0,
              jointStrength:
                target.releasedJointStrength ?? target.jointStrength,
            }
          : target,
        released,
      };
    };
  }

  /** A body's target at one tick and whether a contact has released it. */
  export interface ISampledTarget {
    /** The target the tick applies. */
    target: IAutoMoviePhysicalSimulationInput.ITarget;

    /** Whether a contact has released the body at or before the tick. */
    released: boolean;
  }

  /**
   * Prepare a body's withdrawal of all default actuator effort, applied once:
   * clear the body's forces and
   * torques and set every joint's motors to zero strength, keeping passive
   * damping and the joint constraints. The caller verifies that no explicit
   * protective joint remains active.
   */
  export function prepareRelease(
    world: AutoMovieEngineXpbdWorld,
    body: IAutoMoviePhysicalSimulationInput.IBody,
    bound: IAutoMovieEnginePhysicalBinding,
  ): () => void {
    /*
     * Withdraw all default actuator effort once: clear the body's forces and
     * torques and set every joint's motors to zero strength, keeping passive
     * damping and the joint constraints. The caller verifies that no explicit
     * protective joint remains active.
     */
    const at: number = bound.ids.indexOf(body.id);
    const segments: IAutoMovieEnginePhysicalBinding["segments"][number] =
      bound.segments[at]!;
    const joints: IAutoMovieEnginePhysicalBinding["joints"][number] =
      bound.joints[at]!;
    const release = body.profile.joints.map((joint) =>
      AutoMovieEnginePhysics.prepareConfigurePhysicalJointMotor({ world, joint })({
        current: { x: 0, y: 0, z: 0, w: 1 },
        target: { x: 0, y: 0, z: 0, w: 1 },
        velocity: { x: 0, y: 0, z: 0 },
        targetVelocity: { x: 0, y: 0, z: 0 },
        strength: 0,
      }).motors,
    );
    return (): void => {
    for (const rigid of segments) {
      rigid.resetForces();
      rigid.resetTorques();
    }
    if (bound.released[at] === true) return;
    for (const [index, motors] of release.entries())
      for (const [axis, motor] of motors.entries())
        joints[index]!.motors[axis] = motor;
    bound.released[at] = true;
    };
  }

  /**
   * Contact withdrawal names actual other-body geometry and a local-time
   * window.
   */
  export function admitReleasePolicy(
    input: IAutoMoviePhysicalSimulationInput.IInput,
    body: IAutoMoviePhysicalSimulationInput.IBody,
  ): void {
    /*
     * Contact withdrawal names actual other-body geometry and a local-time window.
     */
    if (body.releaseOnContact === undefined) return;
    const policy: NonNullable<
      IAutoMoviePhysicalSimulationInput.IBody["releaseOnContact"]
    > = body.releaseOnContact;
    const other: IAutoMoviePhysicalSimulationInput.IBody | undefined =
      input.bodies.find(
        (candidate: IAutoMoviePhysicalSimulationInput.IBody): boolean =>
          candidate.id === policy.otherBody,
      );
    function validShapes(
      profile: IAutoMoviePhysicalProfile,
      selected: readonly string[],
    ): boolean {
      return (
        selected.length > 0 &&
        selected.every(
          (id: string, index: number): boolean => selected.indexOf(id) === index,
        ) &&
        selected.every((id: string): boolean =>
          profile.segments.some((segment: IAutoMoviePhysicalSegment): boolean =>
            segment.shapes.some(
              (shape: IAutoMoviePhysicalShape): boolean => shape.id === id,
            ),
          ),
        )
      );
    }
    if (
      body.mode.kind === "kinematic" ||
      policy.start < 0 ||
      policy.end < policy.start ||
      policy.end > input.duration ||
      !other ||
      other === body ||
      !validShapes(body.profile, policy.shapes) ||
      !validShapes(other.profile, policy.otherShapes)
    )
      throw new Error(`${body.id}: invalid contact-triggered release policy`);
  }
}

type Saturated = IAutoMoviePhysicalSimulationInput.IDiagnostic["saturated"];

interface IForecast {
  time: number;
  saturation: (Saturated | undefined)[][];
}

function prepareForecasts(
  bodies: readonly { id: string; joints: readonly { id: string }[] }[],
  diagnostics: readonly IAutoMoviePhysicalSimulationInput.IDiagnostic[],
): (t: number) => IForecast["saturation"] | undefined {
  const forecasts: IForecast[] = [];
  const ordered = diagnostics
    .filter((entry) => !Number.isNaN(entry.time))
    .sort((left, right) => left.time - right.time);
  for (const entry of ordered) {
    let forecast: IForecast | undefined = forecasts.at(-1);
    if (forecast?.time !== entry.time) {
      forecast = { time: entry.time, saturation: [] };
      forecasts.push(forecast);
    }
    for (const [body, candidate] of bodies.entries()) {
      if (candidate.id !== entry.body) continue;
      for (const [place, joint] of candidate.joints.entries())
        if (joint.id === entry.joint)
          (forecast.saturation[body] ??= [])[place] = entry.saturated;
    }
  }
  const first = AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
    forecasts.length,
    (index) => forecasts[index]!.time,
  );
  return (t) => {
    const forecast = forecasts[first(t)];
    return forecast?.time === t ? forecast.saturation : undefined;
  };
}
