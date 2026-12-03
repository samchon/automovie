import {
  AutoMovieEngineMotionRotorcraft,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectoryFailure,
} from "@automovie/interface";

/** Rotorcraft actions with articulated blades. */
export namespace AutoMovieMotionRotorcraft {
  /** One rotor and the rig link that displays its blades. */
  export interface IRotor<
    Link extends string,
  >
    extends AutoMovieEngineMotionRotorcraft.IRotor {
    /** A distinct continuous joint with a +Y spin axis in the body frame. */
    link: Link;
  }

  /** A quadrotor course with its blades named in kernel order. */
  export interface ICourse<
    Link extends string,
  > extends Omit<AutoMovieEngineMotionRotorcraft.IProps, "rotors"> {
    /** Four matched rotors, each bound to its own continuous rig joint. */
    rotors: readonly IRotor<Link>[];
  }

  /** A quadrotor rig and its local course placed on the film clock. */
  export interface IFlight<Link extends string> {
    /** The craft with +Y up and +Z forward and independent blade joints. */
    entity: IAutoMovieEntity<Link>;

    /** The film second corresponding to local second zero. */
    start: number;

    /** The waypoints, craft limits and rotor bindings. */
    course: ICourse<NoInfer<Link>>;
  }

  /** An entity pose plan or the owning quadrotor kernel's refusal. */
  export type IResult<Link extends string> =
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
    | IAutoMovieEngineRefusal<AutoMovieEngineMotionRotorcraft.RefusalKind>;

  /** A single-rotor craft descending on the authored film clock. */
  export interface IAutorotation<Link extends string> {
    /** The craft with +Y along its rotor shaft at rest. */
    entity: IAutoMovieEntity<Link>;

    /** The independent continuous blade link turning about body +Y. */
    rotor: NoInfer<Link>;

    /** The entry and the flare, cushion and touchdown keys in film seconds. */
    descent: AutoMovieEngineMotionRotorcraft.IAutorotation;
  }

  /** A missing or incompatible rotor link. */
  export interface IBindingRefusal extends IAutoMovieMotionTrajectoryFailure {
    /** The origin of the refusal. */
    type: "rotorBinding";
  }

  /**
   * Stage a quadrotor hover or one constant-acceleration flight arc.
   *
   * Use repeated positions for a hover. A moving arc needs both endpoint
   * velocities and every waypoint must lie on the same arc. One heading
   * applies throughout. The prepared blade angles become unwrapped joint
   * travels in degrees. Both the body and blades hold their endpoint poses
   * outside the plan. `waypoint1` and later cues are shifted to film seconds.
   *
   * @see {@link https://github.com/RobotLocomotion/drake/blob/a09e1934c7efe9350ce61edb978375f6c9386862/examples/quadrotor/quadrotor_plant.cc | Drake quadrotor plant used by the engine kernel}
   * @param props The rig, film start and local flight course.
   * @returns The body and blade pose plan or the unchanged kernel refusal
   *   for waypoint timing or geometry, tilt, thrust or rotor configuration.
   */
  export function flight<Link extends string>(
    props: IFlight<Link>,
  ): IResult<Link> {
    const { entity, start, course }: IFlight<Link> = props;
    const flight: ReturnType<typeof AutoMovieEngineMotionRotorcraft.prepare> =
      AutoMovieEngineMotionRotorcraft.prepare(course);
    if (!flight.success) return flight;
    return bind(
      entity,
      start,
      flight.value,
      course.rotors.map(({ link }) => link),
    );
  }

  /**
   * Stage a single-rotor helicopter's authored autorotation descent.
   *
   * The body and rotor share the `entry`, `flare`, `cushion` and `touchdown`
   * seconds. The rotor starts at its rig rest angle and accumulates signed
   * blade travel through the descent. The final pose holds after touchdown.
   *
   * @param props The rig, blade link and film-clock descent keys.
   * @returns The entity plan or the typed blade-binding or descent refusal.
   * @see {@link AutoMovieEngineMotionRotorcraft.autorotate} for trajectory and rotor admission.
   * @see {@link https://www.faa.gov/sites/faa.gov/files/regulations_policies/handbooks_manuals/aviation/helicopter_flying_handbook/hfh_ch11.pdf#page=4 | FAA Helicopter Flying Handbook, chapter 11}
   */
  export function autorotate<Link extends string>(
    props: IAutorotation<Link>,
  ): IResult<Link> | IBindingRefusal {
    const { entity, rotor, descent }: IAutorotation<Link> = props;
    const joint = entity.rig.bones.find(({ bone }) => bone === rotor)?.joint;
    if (
      joint?.type !== "continuous" ||
      joint.coupling !== undefined ||
      joint.interlock !== undefined
    )
      return {
        success: false,
        type: "rotorBinding",
        axis: "rotor",
        value: rotor,
        feasible: null,
        reason: "The blade channel requires an independent continuous joint.",
        fix: "Name a free continuous rotor joint with its axis along body +Y.",
      };
    const prepared = AutoMovieEngineMotionRotorcraft.autorotate(descent);
    return prepared.success
      ? bind(entity, 0, prepared.value, [rotor])
      : prepared;
  }
}

/** Place the kernel's body and ordered blade channels together on the film clock. */
function bind<Link extends string>(
  entity: IAutoMovieEntity<Link>,
  offset: number,
  plan: AutoMovieEngineMotionRotorcraft.IPlan,
  links: readonly Link[],
): IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>> {
  const { start, end, at, turns, instants } = plan;
  return {
    success: true,
    value: {
      entity,
      start: start + offset,
      end: end + offset,
      cycles: [],
      instants: instants.map(
        ({ label, time }): IAutoMovieMotionEntityPlan.IInstant => ({
          name: label,
          time: time + offset,
        }),
      ),
      pose: (t: number): IAutoMovieMotionPose<Link> => {
        const local: number = t - offset;
        const angles: number[] = turns(local);
        return {
          root: at(local).transform,
          links: {},
          travels: Object.fromEntries(
            links.map((link, index): [Link, number] => [link, angles[index]!]),
          ) as IAutoMovieMotionPose<Link>["travels"],
        };
      },
      rate: (t: number): IAutoMovieMotionFrameSample => at(t - offset),
    },
  };
}
