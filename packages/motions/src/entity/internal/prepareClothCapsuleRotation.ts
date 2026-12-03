import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEngineViolationCollector,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSoftBodyObserver,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionCloth } from "../AutoMovieMotionCloth";

/** Capsule geometry expressed relative to the displayed root position. */
export interface IClothCapsuleAttitude {
  readonly rotation: IAutoMovieQuaternion;
  /** Root displacement that keeps its pivot on the translating center of mass. */
  readonly offset?: IAutoMovieVector3;
  readonly a: IAutoMovieVector3;
  readonly b: IAutoMovieVector3;
  readonly distance: (point: IAutoMovieVector3) => number;
}

/** Entry geometry in world axes with the root position as its origin. */
interface IRotationSetup {
  readonly option: AutoMovieMotionCloth.IFixedAxisRotation;
  readonly dt: number;
  readonly times: readonly number[];
  readonly initial: IClothCapsuleAttitude;
  readonly midpoint: IAutoMovieVector3;
  readonly center: IAutoMovieVector3 | null;
  readonly clearPlayback: boolean;
}

/** Prepare the fixed-axis constraint and its contact-driven step response. */
export function prepareClothCapsuleRotation(
  { option, dt, times, initial, midpoint, center, clearPlayback }: IRotationSetup,
  findings: AutoMovieEngineViolationCollector,
): IRotationResponse | undefined {
  const { axis, momentOfInertia, initialAngularVelocity = 0 }: typeof option =
    option;
  const axisMagnitude: number = largestComponent(axis);
  if (!(0 < axisMagnitude && axisMagnitude < Infinity))
    findings.push(
      "range",
      "$input.rotation.axis",
      "a finite nonzero world direction",
      axis,
    );
  if (!(0 < momentOfInertia && momentOfInertia < Infinity))
    findings.push(
      "range",
      "$input.rotation.momentOfInertia",
      "a positive finite moment in kilogram square metres",
      momentOfInertia,
    );
  const initialDelta: number = initialAngularVelocity * dt;
  if (!(Math.abs(initialDelta) < Infinity))
    findings.push(
      "physics",
      "$input.rotation.initialAngularVelocity",
      "a representable capsule angular displacement over the first fixed step",
      initialAngularVelocity,
    );
  const pivot: IAutoMovieVector3 = center ?? midpoint;
  const initialLever: IAutoMovieVector3 | null =
    center === null ? null : AutoMovieEngineVector3.subtract(midpoint, center);
  if (
    !(largestComponent(pivot) < Infinity) ||
    (initialLever !== null && !(largestComponent(initialLever) < Infinity))
  )
    findings.push(
      "physics",
      "$input.prop.bodies[0].body.centerOfMass",
      "a representable center of mass relative to the root and capsule midpoint",
      pivot,
    );
  if (findings.items.length > 0) return undefined;

  const direction: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
  const rotate: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(direction);
  const turnAt = (phase: number): IAutoMovieQuaternion =>
    rotate(phase / AutoMovieEngineQuaternion.DEG2RAD);
  const orient = (turn: IAutoMovieQuaternion): IClothCapsuleOrientation => ({
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(turn, initial.rotation),
    ),
    offset: AutoMovieEngineVector3.subtract(
      pivot,
      AutoMovieEngineQuaternion.rotateVector(turn, pivot),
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
            if (at === 0) return { position: origin, rotation: { ...initial.rotation } };
            const { rotation, offset }: IClothCapsuleOrientation = orient(
              turnAt(at),
            );
            return { position: AutoMovieEngineVector3.add(origin, offset), rotation };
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
      const a: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        turn,
        initial.a,
      );
      const b: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        turn,
        initial.b,
      );
      if (initialLever !== null)
        lever = AutoMovieEngineQuaternion.rotateVector(turn, initialLever);
      attitude = {
        ...orient(turn),
        a,
        b,
        distance: AutoMovieEngineMath.preparePointSegmentDistance(a, b),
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
        AutoMovieEngineVector3.dot(direction, angularImpulse) +
        (lever === null
          ? 0
          : AutoMovieEngineVector3.dot(
              direction,
              AutoMovieEngineVector3.cross(lever, impulse),
            ));
      // Box2D's ApplyAngularImpulse changes angular velocity by impulse over inertia.
      // https://github.com/erincatto/box2d/blob/8c661469c9507d3ad6fbd2fea3f1aa71669c2fe3/src/body.c#L932-L954
      const next: number = rate + moment / momentOfInertia;
      const delta: number = next * dt;
      if (!(Math.abs(delta) < Infinity)) {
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

/** Prepared attitude advancement and reaction to the current boundary. */
interface IRotationResponse {
  readonly clear: IClearRotation | undefined;
  advance(): IClothCapsuleAttitude;
  react: NonNullable<IAutoMovieSoftBodyObserver["capsuleSpatialImpulses"]>;
}

/** The angular phase at a fixed key and its constant-rate playback. */
interface IClearRotation {
  readonly pivot: IAutoMovieVector3;
  angle(): number;
  pose(origin: IAutoMovieVector3, phase: number, fraction: number): IAutoMovieRigidTransform;
}

/** The displayed root attitude and its displacement from the translating origin. */
interface IClothCapsuleOrientation {
  readonly rotation: IAutoMovieQuaternion;
  readonly offset: IAutoMovieVector3;
}

const REVOLUTION: number = 2 * Math.PI;

/** Measure the largest component without overflowing a vector norm. */
function largestComponent(vector: IAutoMovieVector3): number {
  return Math.max(Math.abs(vector.x), Math.abs(vector.y), Math.abs(vector.z));
}
