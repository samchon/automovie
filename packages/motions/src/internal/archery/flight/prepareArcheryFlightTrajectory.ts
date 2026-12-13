import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionProp,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { describePropMotionFinding } from "../../entity-interaction/prop-motion/describePropMotionFinding";
import { ZERO } from "../../reference-frames/ZERO";
import { ARROW_DEFAULT_EMBED } from "./ARROW_DEFAULT_EMBED";
import { ARROW_SPEED_EPSILON } from "./ARROW_SPEED_EPSILON";
import type { ArcheryFlightRefusalCause } from "./ArcheryFlightRefusalCause";
import type { IArcheryFlightHit } from "./IArcheryFlightHit";
import type { IArcheryFlightImpactCandidate } from "./IArcheryFlightImpactCandidate";
import type { IArcheryFlightTrajectory } from "./IArcheryFlightTrajectory";
import type { IArcheryFlightTrajectoryInput } from "./IArcheryFlightTrajectoryInput";
import { findPlaneHit } from "./findPlaneHit";
import { findSphereHit } from "./findSphereHit";
import { prepareArrowTangentBasis } from "./prepareArrowTangentBasis";

/**
 * Prepare a closed-form ballistic arrow flight trajectory with tangent
 * orientation and target-hit impact sticking, evaluated in O(1) at any film second.
 */
export function prepareArcheryFlightTrajectory(
  input: IArcheryFlightTrajectoryInput,
): IAutoMovieResult<
  IArcheryFlightTrajectory | null,
  IAutoMovieMotionProp.IError<ArcheryFlightRefusalCause>
> {
  const {
    origin,
    velocity: v0,
    start,
    duration,
    roll,
    floor,
    targets = [],
  }: IArcheryFlightTrajectoryInput = input;
  const gravity: IAutoMovieVector3 = input.gravity ?? AutoMovieEngineGravity.DOWN;
  const length: number = input.length ?? 0;
  const embed: number =
    input.embed ?? Math.min(ARROW_DEFAULT_EMBED, length);

  const fail = (
    cause: ArcheryFlightRefusalCause,
    axis: string,
    value: unknown,
    reason: string,
    fix: string,
    feasible: IAutoMovieMotionProp.IError<ArcheryFlightRefusalCause>["feasible"] = null,
  ): IAutoMovieResult.IFailure<null, IAutoMovieMotionProp.IError<ArcheryFlightRefusalCause>> => ({
    success: false,
    value: null,
    errors: [
      describePropMotionFinding(
        "",
        "archeryFlight",
        cause,
        { axis, value, reason, fix, feasible },
        { filmTime: start, point: origin },
      ),
    ],
  });

  const speed0: number = AutoMovieEngineVector3.length(v0);
  if (speed0 <= ARROW_SPEED_EPSILON)
    return fail(
      "speed",
      "velocity",
      speed0,
      "an arrow flight needs positive launch speed to define its tangent orientation",
      "supply a nonzero launch velocity in metres per second",
      { kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "m/s" },
    );
  if (duration <= 0)
    return fail(
      "span",
      "duration",
      duration,
      "flight duration must be positive",
      "supply a positive flight duration in seconds",
      { kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "s" },
    );
  if (length < 0)
    return fail(
      "length",
      "length",
      length,
      "arrow length must be nonnegative",
      "supply the arrow length in metres from nock to point",
      { kind: "range", minimum: 0, maximum: null, unit: "m" },
    );
  if (embed < 0 || embed > length)
    return fail(
      "embed",
      "embed",
      embed,
      "embedding depth must lie between zero and the arrow length",
      "supply an embedding depth within [0, length]",
      { kind: "range", minimum: 0, maximum: length, unit: "m" },
    );

  for (let i: number = 0; i < targets.length; ++i) {
    const candidate = targets[i]!;
    if (candidate.kind === "plane") {
      if (AutoMovieEngineVector3.length(candidate.normal) <= 1e-12)
        return fail(
          "target",
          `targets[${i}].normal`,
          candidate.normal,
          "a planar target requires a nonzero outward normal",
          "provide a nonzero normal vector for the target plane",
        );
      if (candidate.radius !== undefined && candidate.radius <= 0)
        return fail(
          "target",
          `targets[${i}].radius`,
          candidate.radius,
          "a circular target disc requires a positive radius",
          "provide a positive disc radius in metres or omit it for an unbounded plane",
          { kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "m" },
        );
    } else if (candidate.radius <= 0) {
      return fail(
        "target",
        `targets[${i}].radius`,
        candidate.radius,
        "a spherical target requires a positive radius",
        "provide a positive sphere radius in metres",
        { kind: "range", minimum: 0, maximum: null, open: "minimum", unit: "m" },
      );
    }
  }

  const u0: IAutoMovieVector3 = AutoMovieEngineVector3.scale(v0, 1 / speed0);
  const tip0: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    origin,
    u0,
    length,
  );
  const orientationOf: (v: IAutoMovieVector3) => IAutoMovieQuaternion =
    prepareArrowTangentBasis(v0, gravity, roll);

  let earliest: IArcheryFlightImpactCandidate | null = null;
  const consider = (found: IArcheryFlightImpactCandidate | null): void => {
    if (found !== null && (earliest === null || found.elapsed < earliest.elapsed))
      earliest = found;
  };

  for (const target of targets) {
    consider(
      target.kind === "plane"
        ? findPlaneHit(tip0, v0, gravity, duration, target)
        : findSphereHit(tip0, v0, gravity, duration, target),
    );
  }
  if (floor !== undefined) {
    consider(
      findPlaneHit(tip0, v0, gravity, duration, {
        kind: "plane",
        id: "ground",
        point: { x: 0, y: floor, z: 0 },
        normal: { x: 0, y: 1, z: 0 },
      }),
    );
  }

  const hit: IArcheryFlightHit | null =
    earliest === null
      ? null
      : ((): IArcheryFlightHit => {
          const found: IArcheryFlightImpactCandidate = earliest;
          const tHit: number = found.elapsed;
          const vHit: IAutoMovieVector3 = {
            x: v0.x + gravity.x * tHit,
            y: v0.y + gravity.y * tHit,
            z: v0.z + gravity.z * tHit,
          };
          const hitSpeed: number = AutoMovieEngineVector3.length(vHit);
          const uHit: IAutoMovieVector3 =
            hitSpeed > ARROW_SPEED_EPSILON
              ? AutoMovieEngineVector3.scale(vHit, 1 / hitSpeed)
              : u0;
          const embedded: IAutoMovieRigidTransform = {
            position: AutoMovieEngineVector3.addScaled(
              found.point,
              uHit,
              embed - length,
            ),
            rotation: orientationOf(vHit),
          };
          return {
            id: found.id,
            time: start + tHit,
            elapsed: tHit,
            point: found.point,
            normal: found.normal,
            velocity: vHit,
            embedded,
          };
        })();

  const flightDuration: number = hit === null ? duration : hit.elapsed;
  const end: number = start + flightDuration;
  const launchTransform: IAutoMovieRigidTransform = {
    position: { ...origin },
    rotation: orientationOf(v0),
  };

  const evaluateInFlight = (tau: number): IAutoMovieMotionFrameSample => {
    const v: IAutoMovieVector3 = {
      x: v0.x + gravity.x * tau,
      y: v0.y + gravity.y * tau,
      z: v0.z + gravity.z * tau,
    };
    const speedSq: number = v.x * v.x + v.y * v.y + v.z * v.z;
    const speed: number = Math.sqrt(speedSq);
    const u: IAutoMovieVector3 =
      speed > ARROW_SPEED_EPSILON
        ? { x: v.x / speed, y: v.y / speed, z: v.z / speed }
        : u0;
    const tip: IAutoMovieVector3 = {
      x: tip0.x + v0.x * tau + 0.5 * gravity.x * tau * tau,
      y: tip0.y + v0.y * tau + 0.5 * gravity.y * tau * tau,
      z: tip0.z + v0.z * tau + 0.5 * gravity.z * tau * tau,
    };
    const position: IAutoMovieVector3 = {
      x: tip.x - length * u.x,
      y: tip.y - length * u.y,
      z: tip.z - length * u.z,
    };
    const rotation: IAutoMovieQuaternion = orientationOf(v);
    const omega: IAutoMovieVector3 =
      speedSq > ARROW_SPEED_EPSILON * ARROW_SPEED_EPSILON
        ? AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.cross(v, gravity),
            1 / speedSq,
          )
        : ZERO;
    const rootVelocity: IAutoMovieVector3 =
      length > 0
        ? AutoMovieEngineVector3.subtract(
            v,
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.cross(omega, u),
              length,
            ),
          )
        : v;
    return {
      transform: { position, rotation },
      velocity: rootVelocity,
      angularVelocity: omega,
      acceleration: { ...gravity },
    };
  };

  const finalTransform: IAutoMovieRigidTransform =
    hit !== null ? hit.embedded : evaluateInFlight(flightDuration).transform;

  const at = (t: number): IAutoMovieMotionFrameSample => {
    if (t < start)
      return {
        transform: {
          position: { ...launchTransform.position },
          rotation: { ...launchTransform.rotation },
        },
        velocity: ZERO,
        angularVelocity: ZERO,
        acceleration: ZERO,
      };
    if (t >= end)
      return {
        transform: {
          position: { ...finalTransform.position },
          rotation: { ...finalTransform.rotation },
        },
        velocity: ZERO,
        angularVelocity: ZERO,
        acceleration: ZERO,
      };
    return evaluateInFlight(t - start);
  };

  const frame = (t: number): IAutoMovieRigidTransform => at(t).transform;

  const instants: readonly Readonly<{ label: string; time: number }>[] =
    hit === null
      ? [{ label: "release", time: start }]
      : [
          { label: "release", time: start },
          { label: "impact", time: hit.time },
        ];

  return {
    success: true,
    value: {
      start,
      end,
      hit,
      instants,
      at,
      frame,
    },
  };
}
