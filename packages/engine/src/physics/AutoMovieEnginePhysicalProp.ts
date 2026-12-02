import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "../motion/IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "../motion/IAutoMovieEnginePrepared";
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
  ): IAutoMovieEnginePrepared<IRollPlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEnginePhysicalProp.roll", [props]);
  }

  /**
   * Slides a prop along a plane until friction stops it.
   *
   * Down a slope of `θ` it accelerates at `g (sin θ − μ cos θ)`. It claims the
   * prop's frame, its attitude held, and an instant `rest`.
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
    | IAutoMovieEnginePrepared<AutoMovieEnginePhysicalProp.ISlidePlan>
    | IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProp.RefusalKind> {
    /*
     * A prop sliding on a plane under gravity and Coulomb friction, integrated
     * once over its interval and read by time.
     *
     * On the plane the prop accelerates by gravity's share along it, `g sin θ`
     * downhill, less the friction `μ g cos θ` against its velocity (JoltPhysics
     * 7f019b7, `Samples/Tests/General/FrictionTest.cpp`, MIT, stages these boxes;
     * its contact solver applies the same Coulomb law). Moving straight down or
     * up the slope, or on level ground, the acceleration is constant along the
     * line of motion; moving across the slope, the friction turns with the
     * velocity, so the state is integrated (classical Runge-Kutta, whose step is
     * exact for constant acceleration) and read by its Hermite knots.
     *
     * Friction above the slope's pull stops the prop; the speed then falls at
     * least `μ g cos θ − g sin θ` a second, which bounds the interval the stop is
     * searched in. The stop is where the velocity's component along the downhill
     * direction (along the start velocity on level ground) reaches zero: moving
     * across or down the slope the velocity turns downhill as it slows, so that
     * component falls to zero; moving straight uphill it rises to zero.
     */
    if (props.surface.friction < 0)
      return refuseKernel(
        "surface",
        "surface.friction",
        props.surface.friction,
        "raise the friction to 0",
        { minimum: 0, unit: "" },
      );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      props.surface.normal,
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
      AutoMovieEngineFilmTolerance.REFINEMENT / (props.end - props.start);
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
    const downhill: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      AutoMovieEngineGravity.DOWN,
      normal,
      support,
    );
    const pull: number = AutoMovieEngineVector3.length(downhill);
    const grip: number = props.surface.friction * support;
    const speed: number = AutoMovieEngineVector3.length(velocity);
    const position: IAutoMovieVector3 = props.from.position;
    if (speed === 0 && pull <= grip)
      return {
        success: true,
        value: held(props, position, props.start),
      };
    const stops: boolean = grip > pull;
    const reference: IAutoMovieVector3 = pull > 0 ? downhill : velocity;
    const uphill: boolean =
      pull > 0 &&
      AutoMovieEngineVector3.dot(velocity, downhill) < 0 &&
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.cross(velocity, downhill),
      ) === 0;
    const rate: (
      t: number,
      x: readonly number[],
    ) => IAutoMovieIntegrateMotionTrajectory.IRate = prepareSlideRate(
      downhill,
      pull,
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
        start: props.start,
        end: stops
          ? Math.max(props.end, props.start + speed / (grip - pull))
          : props.end,
        events: stops
          ? [
              {
                g: prepareSpeedAlong(reference),
                direction: uphill ? "rising" : "falling",
              },
            ]
          : [],
      });
    const rest: number = stops ? trajectory.end : Infinity;
    const still: (position: IAutoMovieVector3) => IAutoMovieMotionFrameSample =
      prepareStill(props);
    const final: IAutoMovieVector3 = place(trajectory.at(trajectory.end).x);
    const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = stops
      ? [{ time: rest, label: "rest" }]
      : [];
    return {
      success: true,
      value: {
        start: props.start,
        end: trajectory.end,
        instants,
        rest,
        at: (t: number): IAutoMovieMotionFrameSample => {
          if (t <= props.start) return still(position);
          if (t >= trajectory.end) return still(final);
          const x: number[] = trajectory.at(t).x;
          const dx: readonly number[] = rate(t, x).dx;
          return {
            transform: {
              position: place(x),
              rotation: { ...props.from.rotation },
            },
            velocity: motion(x),
            angularVelocity: { x: 0, y: 0, z: 0 },
            acceleration: motion(dx),
          };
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
    | IAutoMovieEnginePrepared<ISpinDownPlan>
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
    | IAutoMovieEnginePrepared<IFlutterPlan>
    | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEnginePhysicalProp.flutter", [props]);
  }
}

/*
 * A slide that never moves: the prop rests where it starts.
 */
function held(
  props: AutoMovieEnginePhysicalProp.ISlide,
  position: IAutoMovieVector3,
  rest: number,
): AutoMovieEnginePhysicalProp.ISlidePlan {
  const still: (position: IAutoMovieVector3) => IAutoMovieMotionFrameSample =
    prepareStill(props);
  return {
    start: props.start,
    end: rest,
    instants: [{ time: rest, label: "rest" }],
    rest,
    at: (): IAutoMovieMotionFrameSample => still(position),
  };
}

/*
 * Prepare a prop for its rest at a position, its attitude held.
 */
function prepareStill(
  props: AutoMovieEnginePhysicalProp.ISlide,
): (position: IAutoMovieVector3) => IAutoMovieMotionFrameSample {
  return (position: IAutoMovieVector3): IAutoMovieMotionFrameSample => ({
    transform: {
      position: { ...position },
      rotation: { ...props.from.rotation },
    },
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
    acceleration: { x: 0, y: 0, z: 0 },
  });
}

/*
 * Prepare a slope's pull and grip for the rate of a sliding prop's packed place
 * and velocity.
 */
function prepareSlideRate(
  downhill: IAutoMovieVector3,
  pull: number,
  grip: number,
): (
  t: number,
  x: readonly number[],
) => IAutoMovieIntegrateMotionTrajectory.IRate {
  // From rest the prop starts down the slope, pulled by what friction leaves of
  // gravity.
  const resting: number = pull > grip ? 1 - grip / pull : 0;
  return (
    _t: number,
    x: readonly number[],
  ): IAutoMovieIntegrateMotionTrajectory.IRate => {
    const moving: number = Math.hypot(x[3]!, x[4]!, x[5]!);
    const drag: number = moving > 0 ? grip / moving : 0;
    const drive: number = moving > 0 ? 1 : resting;
    return {
      dx: [
        x[3]!,
        x[4]!,
        x[5]!,
        downhill.x * drive - drag * x[3]!,
        downhill.y * drive - drag * x[4]!,
        downhill.z * drive - drag * x[5]!,
      ],
    };
  };
}

/*
 * Prepare a direction for the speed of a packed place and velocity along it.
 */
function prepareSpeedAlong(
  reference: IAutoMovieVector3,
): (t: number, x: readonly number[]) => number {
  return (_t: number, x: readonly number[]): number =>
    x[3]! * reference.x + x[4]! * reference.y + x[5]! * reference.z;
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
