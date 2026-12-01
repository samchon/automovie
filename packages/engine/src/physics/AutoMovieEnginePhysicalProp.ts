import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEngineMotionPlan } from "../motion/IAutoMovieEngineMotionPlan";
import type { IAutoMovieEnginePrepared } from "../motion/IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "../motion/IAutoMovieEngineRefusal";
import { preparePropSlide } from "./internal/preparePropSlide";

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
    to: number;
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
    to: number;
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
    rate: (seconds: number) => number;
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
    wind?: (point: IAutoMovieVector3, seconds: number) => IAutoMovieVector3;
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
    props: ISlide,
  ): IAutoMovieEnginePrepared<ISlidePlan> | IAutoMovieEngineRefusal<RefusalKind> {
    return preparePropSlide(props);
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
