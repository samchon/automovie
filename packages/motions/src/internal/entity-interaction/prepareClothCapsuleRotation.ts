import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
  type AutoMovieCoreViolationCollector,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSoftBodyObserver,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClothCapsuleAttitude } from "./IClothCapsuleAttitude";
import type { IClothCapsuleOrientation } from "./prepareClothCapsuleRotation-operations/IClothCapsuleOrientation";
import type { IRotationResponse } from "./prepareClothCapsuleRotation-operations/IRotationResponse";
import type { IRotationSetup } from "./prepareClothCapsuleRotation-operations/IRotationSetup";
import { REVOLUTION } from "./prepareClothCapsuleRotation-operations/REVOLUTION";
import { largestComponent } from "./prepareClothCapsuleRotation-operations/largestComponent";

/** Prepare the fixed-axis constraint and its contact-driven step response. */
export function prepareClothCapsuleRotation(
  { option, dt, times, initial, midpoint, center, clearPlayback }: IRotationSetup,
  findings: AutoMovieCoreViolationCollector,
): IRotationResponse | undefined {
  const { axis, momentOfInertia, initialAngularVelocity = 0 }: typeof option =
    option;
  const axisMagnitude: number = largestComponent(axis);
  if (!Number.isFinite(axisMagnitude) || axisMagnitude === 0)
    findings.push(
      "range",
      "$input.rotation.axis",
      "a finite nonzero world direction",
      axis,
    );
  if (!Number.isFinite(momentOfInertia) || momentOfInertia <= 0)
    findings.push(
      "range",
      "$input.rotation.momentOfInertia",
      "a positive finite moment in kilogram square metres",
      momentOfInertia,
    );
  const initialDelta: number = initialAngularVelocity * dt;
  if (!Number.isFinite(initialDelta))
    findings.push(
      "physics",
      "$input.rotation.initialAngularVelocity",
      "a representable capsule angular displacement over the first fixed step",
      initialAngularVelocity,
    );
  const pivot: IAutoMovieVector3 = center ?? midpoint;
  const initialLever: IAutoMovieVector3 | null =
    center === null ? null : AutoMovieCoreVector3.subtract(midpoint, center);
  if (
    !Number.isFinite(largestComponent(pivot)) ||
    (initialLever !== null && !Number.isFinite(largestComponent(initialLever)))
  )
    findings.push(
      "physics",
      "$input.prop.bodies[0].body.centerOfMass",
      "a representable center of mass relative to the root and capsule midpoint",
      pivot,
    );
  if (findings.items.length > 0) return undefined;

  const direction: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(axis);
  const rotate: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(direction);
  const turnAt = (phase: number): IAutoMovieQuaternion =>
    rotate(phase / AutoMovieCoreQuaternion.DEG2RAD);
  const orient = (turn: IAutoMovieQuaternion): IClothCapsuleOrientation => ({
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(turn, initial.rotation),
    ),
    offset: AutoMovieCoreVector3.subtract(
      pivot,
      AutoMovieCoreQuaternion.rotateVector(turn, pivot),
    ),
  });
  let attitude: IClothCapsuleAttitude = initial;
  let lever: IAutoMovieVector3 | null = initialLever;
  let angle: number = 0;
  let rate: number = initialAngularVelocity;
  let stepAngle: number = initialDelta % REVOLUTION;
  return {
    clear: clearPlayback
      ? {
          pivot,
          angle: (): number => angle,
          pose: (origin, phase, fraction): IAutoMovieRigidTransform => {
            // Apply the elapsed fraction before reducing the angle. A full
            // revolution in one step can have identical stored attitudes.
            const elapsed: number = (initialDelta * fraction) % REVOLUTION;
            const at: number = (phase + elapsed) % REVOLUTION;
            if (at === 0)
              return { position: origin, rotation: { ...initial.rotation } };
            const { rotation, offset }: IClothCapsuleOrientation = orient(
              turnAt(at),
            );
            return { position: AutoMovieCoreVector3.add(origin, offset), rotation };
          },
        }
      : undefined,
    advance: (): IClothCapsuleAttitude => {
      if (stepAngle === 0) return attitude;
      angle = (angle + stepAngle) % REVOLUTION;
      if (angle === 0) {
        lever = initialLever;
        attitude = initial;
        return attitude;
      }
      const turn: IAutoMovieQuaternion = turnAt(angle);
      const a: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        turn,
        initial.a,
      );
      const b: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
        turn,
        initial.b,
      );
      if (initialLever !== null)
        lever = AutoMovieCoreQuaternion.rotateVector(turn, initialLever);
      attitude = {
        ...orient(turn),
        a,
        b,
        distance: AutoMovieCoreMath.preparePointSegmentDistance(a, b),
      };
      return attitude;
    },
    react: (step, impulses): void => {
      const reaction: IAutoMovieSoftBodyObserver.ICapsuleSpatialImpulse | undefined =
        impulses[0];
      if (reaction === undefined) return;
      const { angularImpulse, impulse }: typeof reaction = reaction;
      // Shift the moment from the capsule midpoint to the body's center of mass.
      const moment: number =
        AutoMovieCoreVector3.dot(direction, angularImpulse) +
        (lever === null
          ? 0
          : AutoMovieCoreVector3.dot(
              direction,
              AutoMovieCoreVector3.cross(lever, impulse),
            ));
      // Box2D's ApplyAngularImpulse changes angular velocity by impulse over inertia.
      // https://github.com/erincatto/box2d/blob/8c661469c9507d3ad6fbd2fea3f1aa71669c2fe3/src/body.c#L932-L954
      const next: number = rate + moment / momentOfInertia;
      const delta: number = next * dt;
      if (!Number.isFinite(delta)) {
        findings.push(
          "physics",
          "$input.rotation.momentOfInertia",
          `the capsule's angular step after the impulse at film second ${times[step]} must remain representable`,
          momentOfInertia,
        );
        return;
      }
      rate = next;
      stepAngle = delta % REVOLUTION;
    },
  };
}
