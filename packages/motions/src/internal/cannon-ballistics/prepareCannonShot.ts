import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionBallistic,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPose,
  IAutoMovieMotionProp,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionCannon } from "../../cannon/AutoMovieMotionCannon";
import { refusePropMotion } from "../entity-interaction/prop-motion/refusePropMotion";
import { SOLID_SPHERE_GYRATION } from "./SOLID_SPHERE_GYRATION";
import { readShotCentreOffset } from "./readShotCentreOffset";

/**
 * Prepare a piecewise-analytic bouncing round-shot trajectory launched from a
 * cannon's muzzle (`AutoMovieArchetypeCannon.launch`), evaluated in O(1) by
 * film second over exact parabolas and ground impacts.
 */
export function prepareCannonShot<Link extends string>(
  props: AutoMovieMotionCannon.IShotProps<Link>,
): IAutoMovieResult<
  AutoMovieMotionCannon.IShotPlan<Link>,
  IAutoMovieMotionProp.IError<AutoMovieMotionCannon.ShotCause>,
  null
> {
  const { entity, placement, launch, start, duration, ground }: AutoMovieMotionCannon.IShotProps<Link> = props;
  const speed: number = props.muzzleSpeed ?? launch.speed;
  const gravity: IAutoMovieVector3 =
    props.gravity === undefined
      ? { ...AutoMovieEngineGravity.DOWN }
      : { ...props.gravity };
  const groundHeight: number = ground.height ?? 0;
  const friction: number = ground.friction ?? 0;

  if (duration <= 0) {
    return refusePropMotion(
      entity.id,
      "shot",
      null,
      "duration",
      {
        axis: "duration",
        value: duration,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "s",
        },
        reason: "shot flight duration must be positive",
        fix: "supply a positive flight duration in seconds",
      },
      { filmTime: start, point: placement.position },
    );
  }
  if (speed <= 0) {
    const axis: string =
      props.muzzleSpeed === undefined ? "launch.speed" : "muzzleSpeed";
    return refusePropMotion(
      entity.id,
      "shot",
      null,
      "launch",
      {
        axis,
        value: speed,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m/s",
        },
        reason: "muzzle speed must be positive",
        fix: "supply a positive launch speed in metres per second",
      },
      { filmTime: start, point: placement.position },
    );
  }
  if (launch.calibre <= 0) {
    return refusePropMotion(
      entity.id,
      "shot",
      null,
      "launch",
      {
        axis: "launch.calibre",
        value: launch.calibre,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "m",
        },
        reason: "round-shot calibre must be positive",
        fix: "supply a positive shot diameter in metres",
      },
      { filmTime: start, point: placement.position },
    );
  }
  const directionLength: number = AutoMovieEngineVector3.length(
    launch.direction,
  );
  if (directionLength <= 0) {
    return refusePropMotion(
      entity.id,
      "shot",
      null,
      "launch",
      {
        axis: "launch.direction",
        value: launch.direction,
        feasible: null,
        reason: "bore direction must be nonzero",
        fix: "supply a nonzero bore launch direction vector",
      },
      { filmTime: start, point: placement.position },
    );
  }
  if (ground.restitution < 0 || ground.restitution > 1) {
    return refusePropMotion(
      entity.id,
      "shot",
      null,
      "ground",
      {
        axis: "ground.restitution",
        value: ground.restitution,
        feasible: { kind: "range", minimum: 0, maximum: 1, unit: "" },
        reason: "ground restitution must lie in [0, 1]",
        fix: "supply a restitution coefficient between 0 and 1",
      },
      { filmTime: start, point: placement.position },
    );
  }
  if (friction < 0) {
    return refusePropMotion(
      entity.id,
      "shot",
      null,
      "ground",
      {
        axis: "ground.friction",
        value: friction,
        feasible: { kind: "range", minimum: 0, maximum: null, unit: "" },
        reason: "ground friction must be nonnegative",
        fix: "supply a nonnegative Coulomb friction coefficient",
      },
      { filmTime: start, point: placement.position },
    );
  }
  if (gravity.y >= 0) {
    return refusePropMotion(
      entity.id,
      "shot",
      null,
      "gravity",
      {
        axis: "gravity",
        value: gravity.y,
        feasible: {
          kind: "range",
          minimum: null,
          maximum: 0,
          open: "maximum",
          unit: "m/s^2",
        },
        reason: "gravity must act downward against the level ground plane",
        fix: "supply gravity with negative y component",
      },
      { filmTime: start, point: placement.position },
    );
  }
  const shotMass: number | undefined = props.mass ?? entity.bodies[0]?.body.mass;
  if (friction > 0 && (shotMass === undefined || shotMass <= 0)) {
    return refusePropMotion(
      entity.id,
      "shot",
      null,
      "mass",
      {
        axis: "mass",
        value: shotMass ?? 0,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
        },
        reason: "positive shot mass is required when ground friction is nonzero",
        fix: "supply a positive shot mass in kilograms or use an entity with body mass",
      },
      { filmTime: start, point: placement.position },
    );
  }

  const unitLocal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    launch.direction,
    1 / directionLength,
  );
  const worldOrigin: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    placement.position,
    AutoMovieEngineQuaternion.rotateVector(placement.rotation, launch.origin),
  );
  const worldDirection: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(placement.rotation, unitLocal),
  );
  const worldVelocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    worldDirection,
    speed,
  );
  const radius: number = launch.calibre / 2;
  if (worldOrigin.y - radius < groundHeight - 1e-6) {
    return refusePropMotion(
      entity.id,
      "shot",
      null,
      "ground",
      {
        axis: "ground.height",
        value: groundHeight,
        feasible: {
          kind: "range",
          minimum: null,
          maximum: worldOrigin.y - radius,
          unit: "m",
        },
        reason: "muzzle launch sphere begins below the ground plane",
        fix: "lower ground.height or raise the cannon placement above the ground",
      },
      { filmTime: start, point: worldOrigin },
    );
  }

  const end: number = start + duration;
  const prepared: AutoMovieEngineMotionBallistic.IPrepared =
    AutoMovieEngineMotionBallistic.prepare({
      origin: worldOrigin,
      velocity: worldVelocity,
      gravity,
      radius,
      start,
      end,
      impacts: [
        {
          point: { x: 0, y: groundHeight, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
          restitution: ground.restitution,
          friction,
        },
      ],
      ...(friction > 0
        ? {
            spin: {
              angular: { x: 0, y: 0, z: 0 },
              mass: shotMass!,
              gyration: SOLID_SPHERE_GYRATION,
              magnus: 0,
            },
          }
        : {}),
    });

  const centreOffset: IAutoMovieVector3 = readShotCentreOffset(entity);
  const identityRotation: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
  const zeroVector: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  function rootPosition(centre: IAutoMovieVector3): IAutoMovieVector3 {
    return {
      x: centre.x - centreOffset.x,
      y: centre.y - centreOffset.y,
      z: centre.z - centreOffset.z,
    };
  }

  const bounces: readonly AutoMovieMotionCannon.IBounce[] = prepared.impacts.map(
    (
      impact: AutoMovieEngineMotionBallistic.IImpact,
      index: number,
    ): AutoMovieMotionCannon.IBounce => {
      const state: AutoMovieEngineMotionBallistic.IState = prepared.at(impact.time);
      return {
        index: index + 1,
        time: impact.time,
        position: rootPosition(state.position),
        velocity: { ...state.velocity },
      };
    },
  );

  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [
    { name: "launch", time: start },
    ...bounces.map(
      (bounce: AutoMovieMotionCannon.IBounce): IAutoMovieMotionEntityPlan.IInstant => ({
        name: `bounce${bounce.index}`,
        time: bounce.time,
      }),
    ),
  ];

  function root(t: number): IAutoMovieRigidTransform {
    const state: AutoMovieEngineMotionBallistic.IState = prepared.at(t);
    return {
      position: rootPosition(state.position),
      rotation: { ...identityRotation },
    };
  }

  function pose(t: number): IAutoMovieMotionPose<Link> {
    return {
      root: root(t),
      links: {},
      travels: {},
    };
  }

  function rate(t: number): IAutoMovieMotionFrameSample {
    const state: AutoMovieEngineMotionBallistic.IState = prepared.at(t);
    const transform: IAutoMovieRigidTransform = {
      position: rootPosition(state.position),
      rotation: { ...identityRotation },
    };
    if (t < start || t > end) {
      return {
        transform,
        velocity: { ...zeroVector },
        angularVelocity: { ...zeroVector },
        acceleration: { ...zeroVector },
      };
    }
    const resting: boolean =
      Math.abs(state.position.y - (groundHeight + radius)) <= 1e-6 &&
      Math.abs(state.velocity.y) <= 1e-6;
    return {
      transform,
      velocity: { ...state.velocity },
      angularVelocity:
        state.angular === undefined ? { ...zeroVector } : { ...state.angular },
      acceleration: resting ? { ...zeroVector } : { ...gravity },
    };
  }

  return {
    success: true,
    value: {
      entity,
      start,
      end,
      pose,
      root,
      rate,
      cycles: [],
      instants,
      launch: {
        origin: worldOrigin,
        direction: worldDirection,
        speed,
        calibre: launch.calibre,
      },
      bounces,
    },
  };
}
