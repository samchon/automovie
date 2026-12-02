import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "../motion/IAutoMovieEngineMotionPlan";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../motion/internal/refuseKernel";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineGravity } from "./AutoMovieEngineGravity";
import { AutoMovieEngineFilmTolerance } from "../constants/AutoMovieEngineFilmTolerance";
import type { IAutoMovieMotionFrameSample } from "@automovie/interface";
import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";
import { AutoMovieEngineMotionTrajectory } from "../motion/AutoMovieEngineMotionTrajectory";
import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

/**
 * A loose prop rolling, sliding, spinning down or fluttering to the ground.
 *
 * Use it for balls, barrels, wheels, dice, coins, leaves and paper. For flight
 * and bounces use `AutoMovieEngineMotionBallistic`, and for breaking
 * `AutoMovieEnginePhysicalFracture`.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEnginePhysicalProp {
  /** A plane a prop moves on. */
  export interface ISurface {
    /** A point of it, world metres. */
    point: IAutoMovieVector3;

    /** Its outward normal, any nonzero length. */
    normal: IAutoMovieVector3;

    /** The sliding friction, dimensionless, not negative. */
    friction: number;

    /** Rolling resistance over the normal force, dimensionless. */
    resistance: number;
  }

  /** A round prop rolling. */
  export interface IRoll {
    /** Its radius, metres, positive. */
    radius: number;

    /** Its moment of inertia over mass times radius squared, positive. */
    gyration: number;

    /**
     * The axis a barrel or a wheel rolls about in its frame; a ball rolls
     * about any when absent.
     */
    axis?: IAutoMovieVector3;

    /** Its centre's frame at the start, world metres. */
    from: IAutoMovieRigidTransform;

    /** Its centre's velocity, metres per second. */
    velocity: IAutoMovieVector3;

    /** Its angular velocity, radians per second; rolling when absent. */
    spin?: IAutoMovieVector3;

    /** The surface. */
    surface: ISurface;

    /** The film second it starts. */
    start: number;

    /** The film second it is read to. */
    end: number;
  }

  /** A planned roll. */
  export interface IRollPlan extends IAutoMovieEngineMotionPlan {
    /** The film second sliding becomes rolling; `start` when it rolls at once. */
    rolling: number;

    /** The film second it rests; `Infinity` when it never does. */
    rest: number;
  }

  /** A prop sliding without turning. */
  export interface ISlide {
    /** Its frame at the start, world metres. */
    from: IAutoMovieRigidTransform;

    /** Its velocity, metres per second, along the surface. */
    velocity: IAutoMovieVector3;

    /** The surface. */
    surface: ISurface;

    /** The film second it starts. */
    start: number;

    /** The film second it is read to. */
    end: number;
  }

  /** A planned slide. */
  export interface ISlidePlan extends IAutoMovieEngineMotionPlan {
    /** The film second it rests; `Infinity` when it never does. */
    rest: number;
  }

  /** A coin or disc spinning down on its rim. */
  export interface ISpinDown {
    /** Its radius, metres, positive. */
    radius: number;

    /** Its thickness, metres, positive. */
    thickness: number;

    /** Its mass, kilograms, positive. */
    mass: number;

    /** The angle between its face and the surface at the start, degrees. */
    tilt: number;

    /** The point it spins over, world metres, on the surface. */
    point: IAutoMovieVector3;

    /** The surface. */
    surface: ISurface;

    /** The film second it starts. */
    start: number;

    /** The air's viscosity, pascal seconds; air at 20 degrees when absent. */
    viscosity?: number;
  }

  /** A planned spin-down. */
  export interface ISpinDownPlan extends IAutoMovieEngineMotionPlan {
    /** The film second it lies flat. */
    flat: number;

    /** The contact point's turns a second at a film second, hertz. */
    rate: (t: number) => number;
  }

  /** A thin plate falling through air. */
  export interface IFlutter {
    /** Its chord, metres, positive. */
    chord: number;

    /** Its thickness, metres, positive. */
    thickness: number;

    /** Its density, kilograms per cubic metre, positive. */
    density: number;

    /** Its frame at the drop, its chord along +X and its face along +Y. */
    from: IAutoMovieRigidTransform;

    /** Its velocity at the drop, metres per second. */
    velocity: IAutoMovieVector3;

    /** Its turning speed at the drop, degrees per second about its +Z. */
    spin: number;

    /** The film second it is dropped. */
    start: number;

    /** The ground's height, world metres. */
    ground: number;

    /** Wind at a point and film second, metres per second; still absent. */
    wind?: (point: IAutoMovieVector3, t: number) => IAutoMovieVector3;
  }

  /** A planned fall. */
  export interface IFlutterPlan extends IAutoMovieEngineMotionPlan {
    /** Whether it swings side to side, turns over, or both by turns. */
    regime: "steady" | "flutter" | "tumble" | "chaotic";

    /** The film second it meets the ground. */
    landing: number;

    /** Its attitude on the ground. */
    rest: IAutoMovieQuaternion;
  }

  /** Why a prop is refused. */
  export type RefusalKind =
    | "size"
    | "surface"
    | "apart"
    | "leaving"
    | "tilt"
    | "ground";

  /**
   * Rolls a ball, a barrel or a wheel over a plane, skidding first where it
   * must.
   *
   * Once it rolls, its contact point has no speed. It claims the prop's frame,
   * and instants `rolling` and `rest`.
   *
   * Follows bullet3 d3afe76,
   * `examples/RollingFrictionDemo/RollingFrictionDemo.cpp`, zlib, and
   * JoltPhysics 7f019b7, FrictionTest, MIT.
   *
   * @param props The prop, its start and the surface.
   * @returns The roll, or a refusal: `size` (axis `radius` or `gyration`) not
   *   positive: give one that is; `apart` (axis `from`) off the surface: set it
   *   down; `leaving` (axis `velocity`) the surface: use a velocity along it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function roll(
    props: IRoll,
  ):
    | IAutoMovieMotionPreparationSuccess<IRollPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEnginePhysicalProp.roll", [props]);
  }

  /**
   * Slides a prop along a plane until friction stops it.
   *
   * Down a slope of `θ` it accelerates at `g (sin θ − μ cos θ)`. It claims the
   * prop's frame with its attitude held. Permanent rest ends the plan, even
   * beyond the requested read window. A continuing slide holds its sampled
   * position from the supplied end. The initial and final instants sample
   * with zero rates.
   *
   * Follows JoltPhysics 7f019b7, FrictionTest, MIT.
   *
   * @param props The prop, its start and the surface.
   * @returns The slide, or a refusal: `surface` (axis `surface.friction`)
   *   negative: raise it to 0; `surface` (axis `surface.normal`) facing down,
   *   so gravity does not press the prop on it: turn it up; `leaving` (axis
   *   `velocity`) the surface by more than 1 mm over the window: use a
   *   velocity along it.
   */
  export function slide(
    props: AutoMovieEnginePhysicalProp.ISlide,
  ):
    | IAutoMovieMotionPreparationSuccess<AutoMovieEnginePhysicalProp.ISlidePlan>
    | IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProp.RefusalKind> {
    const { surface, start, end, from } = props;
    if (surface.friction < 0)
      return refuseKernel(
        "surface",
        "surface.friction",
        surface.friction,
        "raise the friction to 0",
        { minimum: 0, unit: "" },
      );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      surface.normal,
    );
    const support: number = -AutoMovieEngineVector3.dot(
      AutoMovieEngineGravity.DOWN,
      normal,
    );
    if (support <= 0)
      return refuseKernel(
        "surface",
        "surface.normal",
        normal.y,
        "turn the surface's normal upward so gravity presses the prop on it",
        { minimum: 0, unit: "" },
      );
    // A normal speed that carries the prop off the plane by more than the
    // film's position refinement over the window leaves the surface.
    const across: number = AutoMovieEngineVector3.dot(props.velocity, normal);
    const admitted: number =
      AutoMovieEngineFilmTolerance.REFINEMENT / (end - start);
    if (Math.abs(across) > admitted)
      return refuseKernel(
        "leaving",
        "velocity",
        across,
        "use a velocity along the surface",
        { minimum: -admitted, maximum: admitted, unit: "m/s" },
      );
    const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      props.velocity,
      normal,
      -across,
    );
    const position: IAutoMovieVector3 = { ...from.position };
    const rotation: IAutoMovieQuaternion = { ...from.rotation };
    const still: (position: IAutoMovieVector3) => IAutoMovieMotionFrameSample =
      prepareStill(rotation);
    // The horizontal projection of the normal points downhill. Constructing
    // its vertical component from sin(theta) avoids subtracting nearly equal
    // gravity components on a shallow grade.
    const sine: number = Math.hypot(normal.x, normal.z);
    const pull: number = AutoMovieEngineGravity.STANDARD * sine;
    const grip: number = surface.friction * support;
    // Compute balance from the authored grade. Separately rounded gravity
    // components can turn an exactly balanced slope into a slow drift.
    const grade: number =
      Math.hypot(surface.normal.x, surface.normal.z) / surface.normal.y;
    const braking: number =
      grade === Infinity ? grip - pull : support * (surface.friction - grade);
    const downhill: IAutoMovieVector3 = {
      x: support * normal.x,
      y: -pull * sine,
      z: support * normal.z,
    };
    const speed: number = AutoMovieEngineVector3.length(velocity);
    if (speed === 0 && braking >= 0)
      return {
        success: true,
        value: {
          start,
          end: start,
          instants: [{ time: start, label: "rest" }],
          rest: start,
          at: (): IAutoMovieMotionFrameSample => still(position),
        },
      };

    let rest: number = Infinity;
    let finish: number = end;
    let moving: (t: number) => IAutoMovieMotionFrameSample;
    // A cross-slope component is horizontal and perpendicular to the normal.
    // Removing normal velocity preserves this determinant.
    const straight: boolean =
      props.velocity.x * surface.normal.z ===
      props.velocity.z * surface.normal.x;
    if (grip === 0) {
      moving = prepareParabola(start, position, velocity, downhill, rotation);
    } else if (straight || speed === 0) {
      const uphill: boolean =
        AutoMovieEngineVector3.dot(velocity, downhill) < 0;
      const change: number = uphill ? -pull - grip : -braking;
      const direction: IAutoMovieVector3 =
        speed === 0
          ? AutoMovieEngineVector3.normalize(downhill)
          : {
              x: velocity.x / speed,
              y: velocity.y / speed,
              z: velocity.z / speed,
            };
      const acceleration: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        direction,
        change,
      );
      moving = prepareParabola(
        start,
        position,
        velocity,
        acceleration,
        rotation,
      );
      if (change < 0) {
        const turn: number = start + speed / -change;
        if (braking >= 0) {
          rest = turn;
          finish = rest;
        } else if (turn < end) {
          // The uphill velocity reaches zero. Gravity overcomes static
          // friction, so the second parabola starts downhill at zero speed.
          const ascend = moving;
          const descend = prepareParabola(
            turn,
            ascend(turn).transform.position,
            { x: 0, y: 0, z: 0 },
            AutoMovieEngineVector3.scale(direction, braking),
            rotation,
          );
          moving = (t: number): IAutoMovieMotionFrameSample =>
            t < turn ? ascend(t) : descend(t);
        }
      }
    } else {
      // With transverse speed the friction direction turns. On the moving
      // branch grip*speed + downhill·velocity decreases at grip² - pull².
      // Its zero is the physical stop (arXiv:1106.2247, eq. 20). A guard
      // on this clock remains signed through the last Runge-Kutta step.
      const stop: number =
        braking > 0
          ? start +
            (speed + AutoMovieEngineVector3.dot(downhill, velocity) / grip) /
              (braking * (1 + pull / grip))
          : Infinity;
      const rate: ReturnType<typeof prepareSlideRate> = prepareSlideRate(
        downhill,
        grip,
      );
      const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
        AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
          f: rate,
          x0: [
            position.x,
            position.y,
            position.z,
            velocity.x,
            velocity.y,
            velocity.z,
          ],
          start,
          end: stop === Infinity ? end : stop,
          events:
            stop === Infinity
              ? []
              : [{ g: (t: number): number => stop - t, direction: "falling" }],
        });
      finish = trajectory.end;
      if (trajectory.stopped === 0) rest = finish;
      moving = (t: number): IAutoMovieMotionFrameSample => {
        const x: number[] = trajectory.at(t).x;
        return {
          transform: { position: place(x), rotation: { ...rotation } },
          velocity: motion(x),
          angularVelocity: { x: 0, y: 0, z: 0 },
          acceleration: motion(rate(t, x).dx),
        };
      };
    }

    if (finish <= start && rest === Infinity)
      throw new Error(
        `slide: the interval ${start} to ${finish} is not forward`,
      );
    const final: IAutoMovieVector3 = moving(finish).transform.position;
    const instants: IAutoMovieMotionTrajectory.IPlanInstant[] =
      rest === Infinity ? [] : [{ time: rest, label: "rest" }];
    return {
      success: true,
      value: {
        start,
        end: finish,
        rest,
        instants,
        at: (t: number): IAutoMovieMotionFrameSample => {
          if (t <= start) return still(position);
          if (t >= finish) return still(final);
          return moving(t);
        },
      },
    };
  }

  /**
   * Spins a coin or a disc on its rim until it lies flat, faster and faster.
   *
   * It claims the disc's frame, +Y its axis, and an instant `flat`.
   *
   * Follows Moffatt 2000, "Euler's disk and its finite-time singularity",
   * Nature 404:833.
   *
   * @param props The disc and its tilt.
   * @returns The spin-down, or a refusal: `size` (axis `radius`, `thickness` or
   *   `mass`) not positive: give one that is; `tilt` (axis `tilt`) outside 0 to
   *   90 degrees: use one in `feasible`; `surface` (axis `surface.normal`) not
   *   level: use a level one.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function spinDown(
    props: ISpinDown,
  ):
    | IAutoMovieMotionPreparationSuccess<ISpinDownPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEnginePhysicalProp.spinDown", [props]);
  }

  /**
   * Drops a leaf, a card or a sheet of paper that swings or turns over as it
   * falls.
   *
   * Its shape and weight decide the `regime`. It claims the plate's frame, and
   * an instant `landing`.
   *
   * Follows Andersen, Pesavento and Wang 2005, "Unsteady aerodynamics of
   * fluttering and tumbling plates", J. Fluid Mech. 541:65.
   *
   * @param props The plate and its drop.
   * @returns The fall, or a refusal: `size` (axis `chord`, `thickness` or
   *   `density`) not positive: give one that is; `ground` (axis `ground`) above
   *   the plate: lower it.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function flutter(
    props: IFlutter,
  ):
    | IAutoMovieMotionPreparationSuccess<IFlutterPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEnginePhysicalProp.flutter", [props]);
  }
}

/** Prepare the fixed coefficients of a constant-acceleration segment. */
function prepareParabola(
  start: number,
  position: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  acceleration: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): (t: number) => IAutoMovieMotionFrameSample {
  const half: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    acceleration,
    0.5,
  );
  return (t: number): IAutoMovieMotionFrameSample => {
    const seconds: number = t - start;
    return {
      transform: {
        position: AutoMovieEngineVector3.addScaled(
          position,
          AutoMovieEngineVector3.addScaled(velocity, half, seconds),
          seconds,
        ),
        rotation: { ...rotation },
      },
      velocity: AutoMovieEngineVector3.addScaled(
        velocity,
        acceleration,
        seconds,
      ),
      angularVelocity: { x: 0, y: 0, z: 0 },
      acceleration: { ...acceleration },
    };
  };
}

/** Hold a position at the prepared attitude. */
function prepareStill(
  rotation: IAutoMovieQuaternion,
): (position: IAutoMovieVector3) => IAutoMovieMotionFrameSample {
  return (position: IAutoMovieVector3): IAutoMovieMotionFrameSample => ({
    transform: { position: { ...position }, rotation: { ...rotation } },
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
    acceleration: { x: 0, y: 0, z: 0 },
  });
}

/** Apply the slope's pull and oppose the transverse slide's velocity. */
function prepareSlideRate(
  downhill: IAutoMovieVector3,
  grip: number,
): (
  t: number,
  x: readonly number[],
) => IAutoMovieIntegrateMotionTrajectory.IRate {
  return (
    _t: number,
    x: readonly number[],
  ): IAutoMovieIntegrateMotionTrajectory.IRate => {
    const speed: number = Math.hypot(x[3]!, x[4]!, x[5]!);
    const drag: number = speed > 0 ? grip / speed : 0;
    return {
      dx: [
        x[3]!,
        x[4]!,
        x[5]!,
        downhill.x - drag * x[3]!,
        downhill.y - drag * x[4]!,
        downhill.z - drag * x[5]!,
      ],
    };
  };
}

/*
 * Prepare an offset for the three packed components from it.
 */
function prepareVector(
  offset: number,
): (values: readonly number[]) => IAutoMovieVector3 {
  return (values: readonly number[]): IAutoMovieVector3 => ({
    x: values[offset]!,
    y: values[offset + 1]!,
    z: values[offset + 2]!,
  });
}

/*
 * The place of a packed place and velocity.
 */
const place: (values: readonly number[]) => IAutoMovieVector3 =
  prepareVector(0);

/*
 * Its velocity.
 */
const motion: (values: readonly number[]) => IAutoMovieVector3 =
  prepareVector(3);
