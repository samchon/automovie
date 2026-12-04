import {
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionFlight,
  AutoMovieEngineMotionWing,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieGaitTable,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionLegged,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
} from "@automovie/interface";

import { AutoMovieMotionLegged } from "../legged";
import { prepareBirdWingJoints } from "./internal/prepareBirdWingJoints";

/** Bird actions on an articulated rig and an authored course. */
export namespace AutoMovieMotionBird {
  /** The two planting effectors of the walking rig. */
  export type WalkFoot = "leftFoot" | "rightFoot";

  /** An articulated bird, ground course and its species' measured walks. */
  export interface IWalk<Link extends string>
    extends Omit<
      IAutoMovieMotionLegged.IMove<"walk", WalkFoot, Link, "legs">,
      "cues" | "table" | "transition"
    > {
    /** The height at which the gait rows were measured, in metres. */
    reference: number;

    /** The species' gait data. Walking rows bear for at least half a stride. */
    gait: Omit<IAutoMovieGaitTable.IGait<WalkFoot, "legs">, "change" | "phases">;
  }

  /** An independently driven pair of shoulder hinges. */
  export interface IShoulders<Link extends string> {
    /** Left link whose positive rotation raises the left wing. */
    left: Link;

    /** Right link whose positive rotation raises the right wing. */
    right: Link;
  }

  /** One hinge that folds the outboard wing from its spread rest pose. */
  export interface IFoldHinge<Link extends string> {
    /** A hinge under the corresponding shoulder in the rig. */
    link: Link;

    /** Signed travel from spread to tucked, nonzero and within ±180 degrees. */
    folded: number;
  }

  /** Independently driven fold hinges for intermittent bounding. */
  export interface IFolds<Link extends string> {
    /** Fold of the left wing. */
    left: IFoldHinge<Link>;

    /** Fold of the right wing. */
    right: IFoldHinge<Link>;
  }

  /** Wing modes with a vertical stroke or a held spread pose. */
  export type WingMode = "flap" | "flapBound" | "flapGlide" | "glide" | "soar";

  /** The wing law and its binding to the bird's rig. */
  export interface IWings<
    Link extends string,
  > extends Omit<AutoMovieEngineMotionWing.IProps, "mode"> {
    /** The wing pose to show along the course. */
    mode: WingMode;

    /** Zero travel is the spread pose, with hinge axes oriented per side. */
    shoulders: IShoulders<Link>;

    /** Required for `flapBound`. Other modes use the rig's rest fold. */
    folds?: IFolds<Link>;
  }

  /** An airborne wing motion bound to an entity. */
  export interface IBindWings<Link extends string> {
    /** The bird rig, whose origin follows the course. */
    entity: IAutoMovieEntity<Link>;

    /** Wing dimensions, stroke and rig bindings. */
    wings: IWings<Link>;
  }

  /** A course with airborne manoeuvres. */
  export interface ICourse extends Omit<
    AutoMovieEngineMotionFlight.IProps,
    "legs"
  > {
    /** Legs in the air, in order. */
    legs: readonly Extract<
      AutoMovieEngineMotionFlight.ILeg,
      { type: "climb" | "turn" | "loop" | "roll" }
    >[];
  }

  /** A bird and the flight course its body follows. */
  export interface IFlight<Link extends string> extends IBindWings<Link> {
    /** The authored start, manoeuvres and limits. */
    course: ICourse;
  }

  /** A rig or binding that cannot show the prepared wing motion. */
  export interface IJointRefusal {
    /** The discriminator. */
    success: false;

    /** Distinguishes wing binding refusals from wing and course refusals. */
    type: "wing-joint";

    /** The faulty rig or binding field. */
    axis: string;

    /** The authored value at fault. */
    value: unknown;

    /** The allowed range, when the refusal concerns hinge travel. */
    feasible: IAutoMovieMotionTrajectory.IRange | null;

    /** The change needed to bind the wings. */
    fix: string;
  }

  /** An admitted pose plan or the first refusal from binding or stroke preparation. */
  export type IBindingResult<Link extends string> =
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
    | IAutoMovieEngineRefusal<AutoMovieEngineMotionWing.RefusalKind>
    | IJointRefusal;

  /** An admitted pose plan or the first refusal from the course or wings. */
  export type IFlightResult<Link extends string> =
    | IBindingResult<Link>
    | IAutoMovieEngineRefusal<AutoMovieEngineMotionFlight.RefusalKind>;

  /**
   * Walk a bird along its course with alternating planted feet.
   *
   * The rig declares `leftFoot` and `rightFoot` as its planting effectors.
   * The right foot lands half a stride after the left. Supply the species'
   * observed speeds, stride times and contact durations, with at least half
   * a stride of bearing in each row. The legged command prepares both
   * placements and publishes their contact cues. Wings stay at rig rest.
   *
   * @param props The bird, walking measurements and prepared ground course.
   * @returns The posed walk and its footfalls or the legged refusal.
   * @see AutoMovieMotionLegged.move
   * @see https://doi.org/10.1111/j.1469-7998.1991.tb04794.x Gatesy and Biewener's measured avian stride and duty factors.
   */
  export function walk<Link extends string>(
    props: IWalk<Link>,
  ): IAutoMovieMotionLegged.IMoveResult<"walk", WalkFoot, Link> {
    const { gait, reference, ...motion }: IWalk<Link> = props;
    return AutoMovieMotionLegged.move<"walk", WalkFoot, Link>({
      ...motion,
      table: {
        reference,
        order: ["walk"],
        limbs: [
          { effector: "leftFoot", pair: "legs", side: "left" },
          { effector: "rightFoot", pair: "legs", side: "right" },
        ],
        gaits: { walk: { ...gait, phases: { leftFoot: 0, rightFoot: 0.5 } } },
        follow: { legs: 0 },
        hysteresis: 0,
      },
    });
  }

  /**
   * Bind the wings to a prepared course and publish an entity pose plan.
   *
   * Link binding follows three.js PropertyBinding
   * (`55ac1a2b1c21705e768cac2d0542f48d7e69bd32`,
   * `src/animation/PropertyBinding.js:277`). The three.js bird example keeps
   * the wing animation and the body path separate
   * (`examples/webgl_gpgpu_birds_gltf.html:235` at the same revision).
   *
   * The course owns root placement, rates and named instants. The wing's time
   * starts at the course's first second. Reads outside the course hold the
   * nearer end's wing pose. A continuous `flap` publishes a `wingbeat` clock.
   * Intermittent strokes follow the wing kernel's pauses. The `glide` and
   * `soar` modes keep the wings spread through the course.
   *
   * @param props The entity, wing law and rig links.
   * @param course The prepared course on the film clock.
   * @returns The entity plan, a wing-kernel refusal, or a `wing-joint` refusal
   *   for an inadmissible rig, a missing or shared hinge, a coupled or
   *   interlocked wing binding, or a fold that lacks tucked travel or hangs
   *   from the wrong shoulder. The full stroke must fit every binding's range.
   */
  export function bindWings<Link extends string>(
    props: IBindWings<Link>,
    course: AutoMovieEngineMotionFlight.IPlan,
  ): IBindingResult<Link> {
    const { entity, wings }: IBindWings<Link> = props;
    const wing: ReturnType<typeof AutoMovieEngineMotionWing.prepare> =
      AutoMovieEngineMotionWing.prepare(wings);
    if (!wing.success) return wing;
    const joints: ReturnType<typeof prepareBirdWingJoints<Link>> =
      prepareBirdWingJoints(entity, wings);
    if (!joints.success) return joints;
    const { start, end }: AutoMovieEngineMotionFlight.IPlan = course;
    const travels: (t: number) => IAutoMovieMotionPose<Link>["travels"] =
      wing.value.frequency === 0
        ? (): IAutoMovieMotionPose<Link>["travels"] => ({})
        : (t: number): IAutoMovieMotionPose<Link>["travels"] =>
            joints.value(
              wing.value.at(Math.max(start, Math.min(t, end)) - start),
            );
    const cycles: IAutoMovieMotionCycle[] =
      wings.mode === "flap"
        ? [
            AutoMovieEngineMotionCycle.prepareFromTime({
              name: "wingbeat",
              start,
              end,
              frequency: wing.value.frequency,
            }),
          ]
        : [];
    return {
      success: true,
      value: {
        entity,
        start,
        end,
        pose: (t: number): IAutoMovieMotionPose<Link> => ({
          root: course.at(t).transform,
          links: {},
          travels: travels(t),
        }),
        rate: course.at,
        cycles,
        instants: course.instants.map(
          ({ label, time }): IAutoMovieMotionEntityPlan.IInstant => ({
            name: label,
            time,
          }),
        ),
      },
    };
  }

  /**
   * Fly a bird with an authored course and a flapping or spread-wing pose.
   *
   * The wing kernel owns the harmonic stroke, frequency and intermittent
   * timing (Pennycuick 1990, DOI 10.1242/jeb.150.1.171, and Tobalske 2007,
   * DOI 10.1242/jeb.000273). To stage soaring, supply the course's climbing
   * or banked legs and the `soar` wing mode. The trajectory is prescribed by
   * the caller, including any climb sustained by an updraft.
   *
   * @param props The bird, its wing motion and the course.
   * @returns The pose plan or the first refusal from course or wing binding.
   */
  export function flight<Link extends string>(
    props: IFlight<Link>,
  ): IFlightResult<Link> {
    const course: ReturnType<typeof AutoMovieEngineMotionFlight.prepare> =
      AutoMovieEngineMotionFlight.prepare(props.course);
    return course.success ? bindWings(props, course.value) : course;
  }
}
