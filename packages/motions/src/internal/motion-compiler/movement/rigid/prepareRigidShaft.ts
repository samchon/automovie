import {
  AutoMovieCoreAir,
  AutoMovieCoreMath,
  AutoMovieCorePhysicalProjectile,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHit,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionRigidShapeShaft,
  IAutoMovieMotionRigidTarget,
  IAutoMovieProjectile,
  IAutoMovieProjectileContinue,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileState,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRigidTrack } from "./IRigidTrack";

/** The shaft's own line, from its tail to its tip. */
const SHAFT: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * Fly a shaft point first until its tip strikes the first target in its way,
 * and rest it there.
 *
 * - The tip flies the drag-free parabola of `AutoMovieCoreAir.prepareProjectile`
 *   from the tail's place plus the shaft's length along the launch velocity.
 * - The shaft lies along its velocity. Its starting rotation is first turned
 *   the shortest way onto the launch velocity, and it keeps that roll as a
 *   parallel-transport frame (Godot 7c97c29779, scene/resources/curve.cpp,
 *   `Curve3D::_bake`, "Calculate the Parallel Transport Frame":
 *   `rotate_to_align` of the last forward onto the next). On a ballistic path
 *   every velocity lies in the plane of the launch velocity and gravity, so
 *   those turns compose into one turn from the launch direction to the
 *   present one.
 * - The first strike is `AutoMovieCorePhysicalProjectile.firstContact` of the
 *   tip as a point. That contact is solved by roots against fixed planes and
 *   spheres. A plane target is struck only from the side its normal faces, so
 *   one the tip starts behind is left out. A round face is struck only within
 *   its radius; a crossing outside it is passed and the search goes on.
 * - The rest is `AutoMovieCorePhysicalProjectile.prepareContinueFlight` with
 *   `stick`: the tip goes `embed` on along its velocity, no deeper than the
 *   whole shaft, and the shaft keeps its attitude at the strike.
 *
 * @param props The shaft, the tail's frame at the launch, the launch velocity
 *   (nonzero), gravity, the targets and the seconds it may fly.
 * @returns The tail's frame and its rates by the seconds since the launch,
 *   with `impact` and `impact:<id>` at the strike.
 */
export function prepareRigidShaft(props: {
  readonly shape: IAutoMovieMotionRigidShapeShaft;
  readonly from: IAutoMovieRigidTransform;
  readonly velocity: IAutoMovieVector3;
  readonly gravity: IAutoMovieVector3;
  readonly targets: readonly IAutoMovieMotionRigidTarget[];
  readonly horizon: number;
}): IRigidTrack {
  const { shape, from, velocity, gravity, targets, horizon } = props;
  const length: number = shape.length;
  const launched: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(velocity);
  const aligned: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
    AutoMovieCoreMath.rotationBetween(
      AutoMovieCoreQuaternion.rotateVector(from.rotation, SHAFT),
      launched,
    ),
    from.rotation,
  );
  const attitude = (heading: IAutoMovieVector3): IAutoMovieQuaternion =>
    AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreMath.rotationBetween(launched, heading),
      aligned,
    );
  const tip: IAutoMovieProjectile = {
    origin: AutoMovieCoreVector3.addScaled(from.position, launched, length),
    velocity,
    gravity,
  };
  const flight: (t: number) => IAutoMovieProjectileState =
    AutoMovieCoreAir.prepareProjectile(tip);

  // Each target the tip can meet, by its id.
  const colliders: IAutoMovieProjectileFirstContact.ICollider[] = [];
  const faces: Map<string, IAutoMovieMotionRigidTarget.IPlane> = new Map();
  let thickness: number = Infinity;
  for (const target of targets) {
    if (target.type === "plane") {
      const facing: number = AutoMovieCoreVector3.dot(
        AutoMovieCoreVector3.subtract(tip.origin, target.point),
        target.normal,
      );
      if (facing < 0) continue;
      colliders.push(
        AutoMovieCorePhysicalProjectile.planeCollider(
          target.id,
          target.point,
          target.normal,
        ),
      );
      if (target.radius !== undefined) faces.set(target.id, target);
      continue;
    }
    // The contact reads the ball's geometry alone; a target names no material.
    colliders.push(
      AutoMovieCorePhysicalProjectile.shapeCollider(
        target.id,
        {
          id: target.id,
          kind: "sphere",
          material: "",
          radius: target.radius,
          transform: {
            position: AutoMovieCoreVector3.create(),
            rotation: AutoMovieCoreQuaternion.identity(),
          },
        },
        { position: target.center, rotation: AutoMovieCoreQuaternion.identity() },
      ),
    );
    thickness = Math.min(thickness, 2 * target.radius);
  }

  let struck: IAutoMovieHit | null = null;
  let searched: number = 0;
  let live: IAutoMovieProjectileFirstContact.ICollider[] = colliders;
  while (live.length !== 0 && searched < horizon) {
    const hit: IAutoMovieHit | null = AutoMovieCorePhysicalProjectile.firstContact(
      tip,
      live,
      { start: searched, end: horizon },
      { radius: 0, thickness },
    );
    if (hit === null) break;
    const face: IAutoMovieMotionRigidTarget.IPlane | undefined =
      hit.collider === undefined ? undefined : faces.get(hit.collider);
    if (
      face === undefined ||
      AutoMovieCoreVector3.length(
        AutoMovieCoreVector3.subtract(hit.point, face.point),
      ) <= face.radius!
    ) {
      struck = hit;
      break;
    }
    live = live.filter((collider) => collider.id !== hit.collider);
    searched = hit.time;
  }

  const still: IAutoMovieVector3 = AutoMovieCoreVector3.create();
  const launch: IAutoMovieMotionFrameSample = {
    transform: { position: { ...from.position }, rotation: aligned },
    velocity: still,
    angularVelocity: still,
    acceleration: still,
  };
  const rest: IAutoMovieMotionFrameSample | null =
    struck === null
      ? null
      : ((hit: IAutoMovieHit): IAutoMovieMotionFrameSample => {
          const outcome: IAutoMovieProjectileContinue.IOutcome = {
            kind: "stick",
            depth: Math.min(shape.embed, length),
          };
          const held: IAutoMovieProjectileContinue.ISegment =
            AutoMovieCorePhysicalProjectile.prepareContinueFlight(
              tip,
              outcome,
            )(hit);
          if (held.kind !== "rest")
            throw new Error("A stuck shaft must come to rest.");
          const heading: IAutoMovieVector3 = flight(hit.time).velocity;
          return {
            transform: {
              position: AutoMovieCoreVector3.addScaled(
                held.position,
                AutoMovieCoreVector3.normalize(heading),
                -length,
              ),
              rotation: attitude(heading),
            },
            velocity: still,
            angularVelocity: still,
            acceleration: still,
          };
        })(struck);

  return {
    instants:
      struck === null
        ? []
        : [
            { name: "impact", time: struck.time },
            { name: `impact:${struck.collider}`, time: struck.time },
          ],
    at: (elapsed: number): IAutoMovieMotionFrameSample => {
      if (elapsed <= 0) return launch;
      if (rest !== null && elapsed >= struck!.time) return rest;
      return flying(Math.min(elapsed, horizon));
    },
  };

  /**
   * The tail of a shaft along its velocity `v` under gravity `g`: the shaft
   * turns at `ω = v × g / |v|²`, so the tail moves at `v - L ω × u` and
   * accelerates at `g + L (|w|² u + 2 (g·u) w) / |v|²`, `w = g - (g·u) u`, the
   * second derivative of `u = v / |v|`.
   */
  function flying(elapsed: number): IAutoMovieMotionFrameSample {
    const state: IAutoMovieProjectileState = flight(elapsed);
    const speed: number = AutoMovieCoreVector3.length(state.velocity);
    if (speed === 0)
      return {
        transform: {
          position: AutoMovieCoreVector3.addScaled(state.position, launched, -length),
          rotation: attitude(launched),
        },
        velocity: still,
        angularVelocity: still,
        acceleration: gravity,
      };
    const u: IAutoMovieVector3 = AutoMovieCoreVector3.scale(state.velocity, 1 / speed);
    const along: number = AutoMovieCoreVector3.dot(gravity, u);
    const across: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(gravity, u, -along);
    const turn: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      AutoMovieCoreVector3.cross(state.velocity, gravity),
      1 / (speed * speed),
    );
    return {
      transform: {
        position: AutoMovieCoreVector3.addScaled(state.position, u, -length),
        rotation: attitude(state.velocity),
      },
      velocity: AutoMovieCoreVector3.addScaled(
        state.velocity,
        AutoMovieCoreVector3.cross(turn, u),
        -length,
      ),
      angularVelocity: turn,
      acceleration: AutoMovieCoreVector3.addScaled(
        gravity,
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(u, AutoMovieCoreVector3.dot(across, across)),
          AutoMovieCoreVector3.scale(across, 2 * along),
        ),
        length / (speed * speed),
      ),
    };
  }
}
