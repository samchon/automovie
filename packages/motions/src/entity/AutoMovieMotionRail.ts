import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineMotionMechanism,
  AutoMovieEngineMotionProfile,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieEngineMotionPath,
  IAutoMovieEngineMotionChainAlong,
  IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionProfile,
  IAutoMovieMotionProfileJerkLimited,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Rail and cable vehicles indexed by distance along a fixed world path. */
export namespace AutoMovieMotionRail {
  /** An authored path and a rest-to-rest trip along it. */
  export interface ITrip {
    /** Prepared world track, including its cant, if any. */
    path: AutoMovieEngineMotionPath.IPrepared;

    /** The leading point's arc distances in metres and its travel limits. */
    run: Omit<IAutoMovieMotionProfileJerkLimited, "type">;
  }

  /** One rail vehicle's body and its occupied span along the track. */
  export interface ICar<Link extends string> {
    /** The entity whose root takes this car's frame. */
    entity: IAutoMovieEntity<Link>;

    /** Track distance between the leading and trailing reference points, metres. */
    length: number;

    /** Track distance behind this car before the next one begins, metres. */
    gap?: number;

    /** The entity's root in the leading frame. Omit for a leading-point origin. */
    mount?: IAutoMovieRigidTransform;
  }

  /** A train's track, motion and consist ordered from head to tail. */
  export interface ITrain<Link extends string> extends ITrip {
    /** The cars, from the lead vehicle to the last one. */
    cars: readonly ICar<Link>[];
  }

  /** A train's poses on one clock, read together in consist order. */
  export interface IConsist<Link extends string>
    extends Pick<IAutoMovieMotionEntityPlan<Link>, "start" | "end" | "instants"> {
    /** The cars, ordered exactly as in the call to `train`. */
    entities: readonly IAutoMovieEntity<Link>[];

    /** The cars' poses at a film second, with endpoint poses held outside. */
    at(t: number): IAutoMovieMotionPose<Link>[];
  }

  /** A tram trip for one vehicle spanning two track reference points. */
  export interface ITram<Link extends string> extends ITrip {
    /** The tram car. Its trailing gap has no effect. */
    car: ICar<Link>;
  }

  /** One cable car following a guide point along its cable. */
  export interface ICableCar<Link extends string> extends ITrip {
    /** The carriage and its authored suspension rig. */
    entity: IAutoMovieEntity<Link>;

    /** The entity's root in the cable frame, with +Z along the cable. */
    mount?: IAutoMovieRigidTransform;
  }

  /** A train or tram trip outside its track, or a refused consist geometry. */
  export type IRailRefusal = IAutoMovieEngineRefusal<
    IAutoMovieEngineMotionChainAlong.RefusalKind | "head"
  >;

  /**
   * Run a train or an articulated tram along a prepared track.
   *
   * The first car's leading point follows `run`. Each following car keeps
   * its authored arc distance behind it. The car's forward axis joins its
   * two track reference points. Its local `mount` locates the actual model
   * origin. Closed tracks wrap in either direction. The plan publishes
   * `depart` and `arrive`.
   *
   * Uses the path and chain kernels based on Godot `7c97c29`,
   * `scene/3d/path_3d.cpp` and `scene/3d/spline_ik_3d.cpp`.
   *
   * @param props The cars, track and head travel in metres.
   * @returns The consist plan, or a refusal for invalid consist spans, or
   *   for either end of the run falling outside `[consist length, path length]`
   *   on an open track. The chain reader throws if a car's reference points
   *   coincide at a sampled second.
   * @throws {Error} When the profile refuses the travel limits.
   */
  export function train<Link extends string>(
    props: ITrain<Link>,
  ): IAutoMovieMotionPreparationSuccess<IConsist<Link>> | IRailRefusal {
    const { path, run, cars } = props;
    const motion: IAutoMovieMotionProfile.IPlan =
      AutoMovieEngineMotionProfile.prepare({ ...run, type: "jerk-limited" });
    const laid: ReturnType<typeof AutoMovieEngineMotionChain.alongCurve> =
      AutoMovieEngineMotionChain.alongCurve({
        path,
        links: cars.map(
          ({ entity, length, gap }): IAutoMovieEngineMotionChainAlong.ILink => ({
            link: entity.id,
            length,
            gap,
          }),
        ),
        head: (t: number): number => motion.at(t).value,
      });
    if (!laid.success) return laid;
    const refused: IAutoMovieEngineRefusal<"head"> | null =
      tripRange(props, laid.value.length);
    if (refused !== null) return refused;
    const entities: IAutoMovieEntity<Link>[] = cars.map(
      ({ entity }): IAutoMovieEntity<Link> => entity,
    );
    const places: ((frame: IAutoMovieRigidTransform) => IAutoMovieMotionPose<Link>)[] =
      cars.map(({ mount }) => preparePose<Link>(mount));
    const { start, end } = motion;
    const { at } = laid.value;
    return {
      success: true,
      value: {
        entities,
        start,
        end,
        instants: tripInstants(start, end),
        at: (t: number): IAutoMovieMotionPose<Link>[] =>
          at(t).map((frame, index) => places[index]!(frame)),
      },
    };
  }

  /**
   * Run a single tram car between two positions along its track.
   *
   * The car follows its leading and trailing track points with the same
   * reference-frame convention and track limits as `train`. `depart` and
   * `arrive` can cue doors or boarding against the returned entity plan.
   *
   * @param props The tram, its track and the leading point's travel in metres.
   * @returns The tram plan or the train command's refusal for its one car.
   * @throws {Error} When the profile refuses the travel limits.
   */
  export function tram<Link extends string>(
    props: ITram<Link>,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
    | IRailRefusal {
    const { car, path, run } = props;
    const result = train({ path, run, cars: [car] });
    if (!result.success) return result;
    const { start, end, at, instants } = result.value;
    return {
      success: true,
      value: {
        entity: car.entity,
        start,
        end,
        instants,
        cycles: [],
        rate: (): null => null,
        pose: (t: number): IAutoMovieMotionPose<Link> => at(t)[0]!,
      },
    };
  }

  /**
   * Drive a cable carriage along its authored cable centreline.
   *
   * The guide frame is tangent to the cable. A local mount places the model
   * relative to that frame. The carriage holds at each end and publishes
   * `depart` and `arrive`. The guide frame prescribes attitude throughout.
   *
   * Uses the path constraint based on Jolt `7f019b7`,
   * `Jolt/Physics/Constraints/PathConstraint.cpp`.
   *
   * @param props The carriage, cable and guide-point travel in metres.
   * @returns The carriage plan or a `head` refusal for an endpoint outside an
   *   open cable's arc range `[0, path length]`.
   * @throws {Error} When the profile refuses the travel limits.
   */
  export function cableCar<Link extends string>(
    props: ICableCar<Link>,
  ):
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
    | IAutoMovieEngineRefusal<"head"> {
    const refused: IAutoMovieEngineRefusal<"head"> | null = tripRange(props, 0);
    if (refused !== null) return refused;
    const { entity, mount, path, run } = props;
    const motion: IAutoMovieMotionProfile.IPlan =
      AutoMovieEngineMotionProfile.prepare({ ...run, type: "jerk-limited" });
    const place = preparePose<Link>(mount);
    const along: (distance: number) => IAutoMovieRigidTransform =
      AutoMovieEngineMotionMechanism.prepareAlong({ path, ratio: 1 });
    const { start, end, at } = motion;
    return {
      success: true,
      value: {
        entity,
        start,
        end,
        instants: tripInstants(start, end),
        cycles: [],
        rate: (): null => null,
        pose: (t: number): IAutoMovieMotionPose<Link> =>
          place(along(at(t).value)),
      },
    };
  }
}

/** Admit both limits of the monotone trip on open track. */
function tripRange(
  { path, run }: AutoMovieMotionRail.ITrip,
  minimum: number,
): IAutoMovieEngineRefusal<"head"> | null {
  if (path.closed) return null;
  const maximum: number = path.length;
  for (const endpoint of ["from", "to"] as const) {
    const value: number = run[endpoint];
    if (value < minimum || value > maximum)
      return {
        success: false,
        type: "head",
        axis: `run.${endpoint}`,
        value,
        feasible: { type: "range", minimum, maximum, unit: "m" },
        fix: "Set the head's arc distance within the occupied track range.",
      };
  }
  return null;
}

/** Bind a model origin to its track frame. */
function preparePose<Link extends string>(
  mount?: IAutoMovieRigidTransform,
): (frame: IAutoMovieRigidTransform) => IAutoMovieMotionPose<Link> {
  if (mount === undefined)
    return (root: IAutoMovieRigidTransform): IAutoMovieMotionPose<Link> => ({
      root,
      links: {},
      travels: {},
    });
  const offset: IAutoMovieRigidTransform = {
    position: { ...mount.position },
    rotation: { ...mount.rotation },
  };
  return (frame: IAutoMovieRigidTransform): IAutoMovieMotionPose<Link> => ({
    root: AutoMovieEngineRigidTransform.prepareCompose(frame)(offset),
    links: {},
    travels: {},
  });
}

/** Name the two standing stops of a rail trip. */
function tripInstants(
  start: number,
  end: number,
): IAutoMovieMotionEntityPlan.IInstant[] {
  return [
    { name: "depart", time: start },
    { name: "arrive", time: end },
  ];
}
