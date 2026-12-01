import type {
  IAutoMoviePhysicalShapeHull,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "../motion/IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "../motion/IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";

/**
 * Breaking a rigid prop into fragments, and throwing bodies by an explosion.
 *
 * Break the prop with `shatter`, then fly each fragment with `fling`. For a
 * whole body thrown without breaking use `AutoMovieEngineMotionBallistic`.
 * Skill changes nothing here.
 */
export namespace AutoMovieEnginePhysicalFracture {
  /** A convex body to shatter. */
  export interface IBody {
    /** Its hull, in its own frame, metres. */
    shape: IAutoMoviePhysicalShapeHull;

    /** Its density, kilograms per cubic metre, positive. */
    density: number;

    /** Its frame as it breaks, world metres. */
    pose: IAutoMovieRigidTransform;

    /** Its velocity then, metres per second. */
    velocity: IAutoMovieVector3;

    /** Its angular velocity then, radians per second. */
    angularVelocity: IAutoMovieVector3;
  }

  /** A break. */
  export interface IShatter {
    /** The bodies, one or more convex parts of one solid. */
    bodies: readonly IBody[];

    /** How many fragments, at least 2. */
    count: number;

    /** The blow's point, world metres; the seeds gather near it. */
    point: IAutoMovieVector3;

    /** How close the seeds gather to the point, 0 even to 1 all near. */
    gather: number;

    /** The blow's impulse on the whole, newton seconds. */
    impulse: IAutoMovieVector3;

    /** The energy that parts the fragments, joules, not negative. */
    energy: number;

    /** The seed; equal seeds give equal fragments. */
    seed: string;
  }

  /** One fragment. */
  export interface IFragment {
    /** Its convex cell about its centre of mass, metres. */
    shape: IAutoMoviePhysicalShapeHull;

    /** Its mass, kilograms. */
    mass: number;

    /** Its volume, cubic metres. */
    volume: number;

    /** Its frame as it breaks, world metres. */
    pose: IAutoMovieRigidTransform;

    /** Its velocity, metres per second. */
    velocity: IAutoMovieVector3;

    /** Its angular velocity, radians per second. */
    angularVelocity: IAutoMovieVector3;
  }

  /** A body near an explosion. */
  export interface IThrown {
    /** Its centre of mass, world metres. */
    centre: IAutoMovieVector3;

    /** Its mass, kilograms, positive. */
    mass: number;

    /** The area it shows the blast, square metres, positive. */
    area: number;
  }

  /** An explosion. */
  export interface IExplosion {
    /** Its centre, world metres. */
    centre: IAutoMovieVector3;

    /** The energy released, joules, positive. */
    energy: number;

    /** The film second it goes off. */
    seconds: number;

    /** The bodies it throws. */
    bodies: readonly IThrown[];
  }

  /** What the blast gives one body. */
  export interface IBlast {
    /** The film second the front reaches it. */
    arrival: number;

    /** The impulse on it, newton seconds. */
    impulse: IAutoMovieVector3;

    /** The velocity it gains, metres per second. */
    velocity: IAutoMovieVector3;

    /** The peak pressure at it over the air's, pascals. */
    pressure: number;
  }

  /** Why a break is refused. */
  export type RefusalKind = "count" | "bodies" | "energy";

  /** One fragment or thrown body in the air. */
  export interface IFlung {
    /** The fragment. */
    fragment: IFragment;

    /** The film second it leaves. */
    start: number;

    /** The film second it is read to. */
    to: number;

    /** The ground's height, world metres. */
    ground: number;

    /** The speed kept on each bounce, 0 to 1. */
    restitution: number;

    /** The ground's friction, not negative. */
    friction: number;
  }

  /**
   * Cuts a solid into convex fragments that together fill it.
   *
   * The seed places the cuts. The fragments share the blow's impulse and the
   * parting energy, and keep the solid's motion.
   *
   * Follows bullet3 d3afe76,
   * `examples/VoronoiFracture/VoronoiFractureDemo.cpp`, zlib.
   *
   * @param props The solid, the blow and the seed.
   * @returns The fragments, or a refusal: `count` (axis `count`) under 2: raise
   *   it; `bodies` (axis `bodies`) for none: give one; `energy` (axis `energy`)
   *   negative: raise it to 0.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function shatter(
    props: IShatter,
  ):
    | IAutoMovieEnginePrepared<IFragment[]>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEnginePhysicalFracture.shatter", [props]);
  }

  /**
   * Reads when a blast in free air reaches each body, and the velocity it
   * gives.
   *
   * Add the velocity to the body's own and fly it. Walls do not shield a body:
   * leave out the ones behind cover. No seed changes it.
   *
   * Follows Taylor 1950, "The formation of a blast wave by a very intense
   * explosion", Proc. R. Soc. A 201:159. No open source under a usable licence
   * computes one.
   *
   * @param props The explosion and the bodies.
   * @returns Each body's blast, in the bodies' order, or a refusal: `energy`
   *   (axis `energy`) not positive: give one that is; `bodies` (axis
   *   `bodies[i].centre`) at the explosion's centre: move it off.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function explode(
    props: IExplosion,
  ): IAutoMovieEnginePrepared<IBlast[]> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEnginePhysicalFracture.explode", [props]);
  }

  /**
   * Flies a fragment, bounces it and lets it come to rest.
   *
   * It claims the fragment's frame, and instants `bounce<k>` and `rest`. No
   * seed and no refusal.
   *
   * Follows bullet3 d3afe76, zlib, over `AutoMovieEngineMotionBallistic` and
   * `AutoMovieEnginePhysicalProp.slide`.
   *
   * @param props The fragment and the ground.
   * @returns Its frame by time.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function fling(props: IFlung): IAutoMovieEngineMotionPlan {
    return pendingKernel("AutoMovieEnginePhysicalFracture.fling", [props]);
  }
}
