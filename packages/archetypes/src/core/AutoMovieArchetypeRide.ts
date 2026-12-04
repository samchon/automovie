import { AutoMovieEngineMotionTrajectory } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "./AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "./AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "./AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeSpan } from "./AutoMovieArchetypeSpan";
import { AutoMovieArchetypeTrajectory } from "./AutoMovieArchetypeTrajectory";
import type {
  ITowedSample as IArchetypeTowedGeometryTowedSample,
  ITowedRide as IArchetypeTowedGeometryTowedRide,
} from "../internal/towing-geometry/ArchetypeTowedGeometry";
import * as ArchetypeTowing from "../internal/towing-geometry/ArchetypeTowing";

/**
 * A moving support in time: an archetype following a trajectory, with whatever of
 * it moves as it goes.
 *
 * A ride is what the support publishes for whoever is carried by it or walks
 * beside it: at any second, the archetype in its state at that second, the
 * placement of its root in the world, and through `frame` the world frame of
 * any of its contacts, which is the support frame a seated, standing or holding
 * body is kept on. Its named instants are the trajectory's, plus those the support
 * adds, such as a crank's top dead centres or a horse's footfalls.
 */
export namespace AutoMovieArchetypeRide {
  /** The support at a second. */
  export interface ISample<
    Id extends string,
    Dimension extends string,
  > extends IPose<Id, Dimension> {
    /** Where the support is on its trajectory. */
    trajectory: AutoMovieArchetypeTrajectory.IState;

    /**
     * The lines a towing ride lays between the leader and this support at that
     * second, in the world; absent when it lays none.
     */
    lines?: readonly ILineState[];
  }

  /**
   * A line between two independently moving supports, such as a trace from a
   * horse's collar to a cart's single tree, or a driving line from the bit
   * through the terrets to the driver's hands: a round strap through its points
   * in order, each a point of the leader or of the towed support.
   */
  export interface ILine {
    /** The line's id, unique among a ride's lines. */
    id: string;

    /** The strap's radius, metres. */
    radius: number;

    /** The points the line runs through, in order; at least two. */
    points: readonly ILinePoint[];
  }

  /**
   * One point of a line: an end on the leader's posed model, one on the towed
   * support's, or a point a performer holds it at.
   */
  export type ILinePoint = ILineLeaderPoint | ILineTrailerPoint | ILineHeld;

  /** A point attached to the leader's posed model. */
  export interface ILineLeaderPoint {
    /** Identifies a leader anchor. */
    type: "leader";

    /** The end on the leader's model. */
    leader: AutoMovieArchetypeSpan.IEnd;

    /** A leader anchor has no trailer connection. */
    trailer?: never;

    /** A leader anchor has no held point. */
    held?: never;
  }

  /** A point attached to the towed support's posed model. */
  export interface ILineTrailerPoint {
    /** Identifies a trailer anchor. */
    type: "trailer";

    /** The end on the towed support's model. */
    trailer: AutoMovieArchetypeSpan.IEnd;

    /** A trailer anchor has no leader connection. */
    leader?: never;

    /** A trailer anchor has no held point. */
    held?: never;
  }

  /**
   * A line point held by a performer: its world position at each film second,
   * such as a driver's displayed palm, so a held line follows the hand that
   * shakes, takes up or gives it.
   */
  export interface ILineHeld {
    /** Identifies a held point. */
    type: "held";

    /** The held point in the world, metres, at a film second. */
    held: (t: number) => IAutoMovieVector3;

    /** A held point has no leader connection. */
    leader?: never;

    /** A held point has no trailer connection. */
    trailer?: never;
  }

  /** A line at one second. */
  export interface ILineState {
    /** The line's id. */
    id: string;

    /** The strap's radius, metres. */
    radius: number;

    /** Its points in the world, metres, in order. */
    points: readonly IAutoMovieVector3[];
  }

  /**
   * What moves with the trajectory at one of its states: the archetype in its state
   * there and its root's placement in the world.
   */
  export interface IPose<Id extends string, Dimension extends string> {
    /** The archetype in its state at that point of the trajectory. */
    archetype: AutoMovieArchetype<Id, Dimension>;

    /**
     * The placement of the archetype's root in the world, which may differ from
     * the trajectory's own by a lean or a bob.
     */
    placement: IAutoMovieTransform;

    /**
     * One contact's frame in the archetype's space at this pose, read from what
     * carries it alone, without posing the whole model; undefined, or absent,
     * where only the posed `archetype` places it. A ride's `frame` reads it
     * first, so a carried reader's seat or stirrup does not pose a whole
     * horse.
     *
     * @param id The contact's id, one the archetype declares.
     * @returns The frame, or undefined.
     */
    frame?(id: Id): IAutoMovieTransform | undefined;
  }

  /**
   * An archetype carried along a planned trajectory: its pose and contact frames at
   * any film second.
   */
  export interface IRide<Id extends string, Dimension extends string> {
    /** The planned trajectory. */
    plan: AutoMovieArchetypeTrajectory.IPlan;

    /** The film second the ride ends, its trajectory's `duration`. */
    duration: number;

    /** Named instants in time order. */
    instants: readonly IRideInstant[];

    /**
     * The support at a second, held at its start before its trajectory begins and
     * at its end after it ends.
     */
    at: (t: number) => ISample<Id, Dimension>;

    /** Read a model and contacts from one shared sample, when supported. */
    read?(t: number): IReading<Id, Dimension>;

    /**
     * The world frame of one of the support's contacts at a second, seconds
     * held to the ride as `at` holds them; an id the archetype lacks is refused
     * as `AutoMovieArchetype.affordance` refuses it.
     */
    frame(id: Id, t: number): IAutoMovieTransform;
  }

  /** The model and world contact queries of one sampled ride state. */
  export interface IReading<Id extends string, Dimension extends string> {
    sample: ISample<Id, Dimension>;
    frame(id: Id): IAutoMovieTransform;
  }

  /** The world placement and selected contact frames at one tow instant. */
  export type ITowedSample<Id extends string> =
    IArchetypeTowedGeometryTowedSample<Id>;

  /** A ride with an exact arbitrary-time contact query for the towed support. */
  export type ITowedRide<
    Id extends string,
    Dimension extends string,
  > = IArchetypeTowedGeometryTowedRide<Id, Dimension>;

  /** A tow that can return the leader it read when placing the trailer. */
  export interface ITowedWithLeader<
    LeaderId extends string,
    LeaderDimension extends string,
    Id extends string,
    Dimension extends string,
  > extends ITowedRide<Id, Dimension> {
    readTow(t: number): ITow<LeaderId, LeaderDimension, Id, Dimension>;
  }

  /** The leader and trailer from one tow sample. */
  export interface ITow<
    LeaderId extends string,
    LeaderDimension extends string,
    Id extends string,
    Dimension extends string,
  > {
    leader: ISample<LeaderId, LeaderDimension>;
    trailer: ISample<Id, Dimension>;
  }

  /**
   * The towed trailer's support mode with its pose and line edits.
   *
   * A level tow has no producer support, a `singleAxle` tow pitches on the
   * trajectory datum, a `terrain` tow also requires the authored ground reader and
   * a `fixedGround` tow keeps both declared axles grounded. An untagged
   * producer support selects its mode by its own `kind`.
   */
  export type ITowedOptions<
    Id extends string,
    Dimension extends string,
  > = ArchetypeTowing.IOptions<Id> & ITowedEdits<Id, Dimension>;

  /**
   * A ride of an archetype along a trajectory.
   *
   * @param archetype The support at rest.
   * @param trajectory The trajectory its root follows, or its plan when the caller has
   *   already planned it.
   * @param pose The support's model and root placement at the current trajectory
   *   state and film second. Without a poser the source model follows the
   *   trajectory unchanged.
   * @param instants Instants the support adds to the trajectory's.
   * @returns The ride.
   * @throws {AutoMovieArchetypeRefusal} As {@link AutoMovieArchetypeTrajectory.plan}
   *   does for a malformed trajectory.
   */
  export function along<Id extends string, D extends string>(
    archetype: AutoMovieArchetype<Id, D>,
    trajectory: AutoMovieArchetypeTrajectory.ITrajectory | AutoMovieArchetypeTrajectory.IPlan,
    pose?: (
      state: AutoMovieArchetypeTrajectory.IState,
      t: number,
    ) => IPose<Id, D>,
    instants: readonly IAlongInstant[] = [],
  ): IRide<Id, D> {
    const plan: AutoMovieArchetypeTrajectory.IPlan =
      trajectory.kind === "plan"
        ? trajectory
        : AutoMovieArchetypeTrajectory.plan(archetype.archetype, trajectory);
    function read(t: number): IReading<Id, D> {
      const state: AutoMovieArchetypeTrajectory.IState = plan.at(t);
      const posed: IPose<Id, D> | undefined = pose?.(state, t);
      const placement: IAutoMovieTransform = posed?.placement ?? state.placement;
      // The posed model is read only when the caller first reads it, and
      // once: a caller of the placement or the trajectory alone poses nothing.
      let model: AutoMovieArchetype<Id, D> | undefined;
      const sample: ISample<Id, D> = {
        get archetype(): AutoMovieArchetype<Id, D> {
          model ??= posed?.archetype ?? archetype;
          return model;
        },
        placement,
        trajectory: state,
      };
      return { sample, frame };

      function frame(id: Id): IAutoMovieTransform {
        const rest: IAutoMovieAffordance = archetype.affordance(id);
        return AutoMovieArchetypeFrame.compose(
          placement,
          posed === undefined
            ? rest.frame
            : (posed.frame?.(id) ?? sample.archetype.affordance(id).frame),
        );
      }
    }
    const ride: IRide<Id, D> = {
      plan,
      duration: plan.end,
      instants: [...plan.instants, ...instants].sort(
        (p: { time: number }, q: { time: number }): number =>
          p.time - q.time,
      ),
      at: (t: number): ISample<Id, D> => read(t).sample,
      read,
      frame: (id: Id, t: number): IAutoMovieTransform => read(t).frame(id),
    };
    return ride;
  }

  /**
   * Ride a rigid articulated model. The travel reader is given a contact id
   * when a named frame needs only its carrier's inputs. A foreign or flexible
   * model requests full travels and uses its ordinary poser.
   */
  export function articulated<Id extends string, D extends string>(
    model: AutoMovieArchetype<Id, D>,
    plan: AutoMovieArchetypeTrajectory.IPlan,
    read: (
      state: AutoMovieArchetypeTrajectory.IState,
      t: number,
      contact?: Id,
    ) => Partial<Record<Id, number>>,
    options: IArticulatedOptions = {},
  ): IRide<Id, D> {
    const site: ReturnType<typeof model.prepareArticulateSite> =
      model.prepareArticulateSite();
    return along(
      model,
      plan,
      (
        state: AutoMovieArchetypeTrajectory.IState,
        t: number,
      ): IPose<Id, D> => {
        return {
          get archetype(): typeof model {
            return model.articulate(read(state, t));
          },
          placement: options.placement?.(state, t) ?? state.placement,
          ...(site === undefined
            ? {}
            : {
                frame: (id: Id): IAutoMovieTransform | undefined =>
                  site(id, read(state, t, id))?.frame,
              }),
        };
      },
      options.instants,
    );
  }

  /**
   * A trailer towed by a leader: the trailer's coupling held on the leader's
   * hitch at every second, and its axle following as a single-axle trailer
   * does, its heading lagging into the turns.
   *
   * The trailer is drawn by any ride, a car's, a horse's or a cart's along a
   * trajectory. Its axle line, the trailer's own `X` axis through `axle`, never
   * slides sideways, so its heading turns toward the hitch at the hitch's
   * sideways speed over the coupling's distance ahead of the axle; the heading
   * is integrated from the leader's start, the trailer then aligned behind the
   * hitch, by the engine's integrator (`integrateMotionTrajectory`), so the
   * trailer's path depends only on the leader's and its own start. A
   * four-wheeled wagon is two such links: its pole and front axle turn about
   * the front axle's pivot, trailing the hitch, and its body trails the pivot
   * on its rear axle, the front axle's articulation set to the two links'
   * difference. The ride publishes the leader's plan and instants, and at each
   * second the leader's trajectory state with the trailer's placement. The lines
   * given in `lines` run between the two: at every second each of their points
   * is found on the leader's model as the leader's ride poses and places it, or
   * on the trailer's as this ride does, so a trace or a driving line stays on
   * both at once, whatever either does.
   *
   * @param leader The leader's ride.
   * @param hitch The leader's contact the trailer is hitched to.
   * @param trailer The trailer at rest.
   * @param coupling The trailer's contact held on the hitch. It must lie ahead
   *   along +Z, except that declared single-axle support can tow a rear contact
   *   in reverse.
   * @param options Support is producer-read axle geometry: a single axle
   *   permits body pitch, and fixedGround keeps two axles grounded with an
   *   optional drawbar hinge. Without it only an unchanged level coupling
   *   height is supported. Existing axle/front declarations must agree with
   *   supplied support; pose supplies current articulations and lines supplies
   *   inter-model spans. ground, with single-axle support, seats the wheels on
   *   the authored plane under the axle instead of the leader's trajectory datum.
   *   An optional `type` names the mode, and the option types admit only the
   *   support and ground that mode reads.
   * @returns The trailer's ride.
   * @throws {AutoMovieArchetypeRefusal} For inconsistent support/options, an
   *   unreachable or unsupported hitch height, an invalid support/articulation,
   *   a coupling that does not close, a nonpositive projected reach, missing
   *   contacts/line ends or front steering beyond its declared lock.
   */
  export function towed<
    LeaderId extends string,
    LeaderDimension extends string,
    Id extends string,
    Dimension extends string,
  >(
    leader: IRide<LeaderId, LeaderDimension>,
    hitch: LeaderId,
    trailer: AutoMovieArchetype<Id, Dimension>,
    coupling: Id,
    options: ITowedOptions<Id, Dimension> = {},
  ): ITowedWithLeader<LeaderId, LeaderDimension, Id, Dimension> {
    const geometry: ArchetypeTowing.IPrepared<Id> = ArchetypeTowing.prepare(
      trailer,
      coupling,
      options,
    );
    const front: ArchetypeTowing.IFront<Id> | null = geometry.front;
    // The hitch is one contact of the leader, read by itself on every route.
    function hitchAt(t: number): IAutoMovieVector3 {
      return leader.frame(hitch, t).translation;
    }
    function groundAt(t: number): number {
      return leader.plan.at(t).placement.translation.y;
    }
    const end: number = Math.max(leader.duration, 1e-3);
    const start: IAutoMovieVector3 = AutoMovieArchetypeFrame.axis(
      leader.at(0).placement,
      "z",
    );
    const yaw: number = Math.atan2(start.x, start.z);

    // The headings, radians about +Y: the first link's turning toward the hitch at its sideways speed over its reach; a second link's toward the pivot at the pivot's sideways speed over the body's length.
    const heading: IAutoMovieIntegrateMotionTrajectory.ITrajectory = (() => {
      return AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
        f: (
          t: number,
          x: readonly number[],
        ): IAutoMovieIntegrateMotionTrajectory.IRate => {
          const ahead: IAutoMovieVector3 = hitchAt(t + 5e-4);
          const behind: IAutoMovieVector3 = hitchAt(t - 5e-4);
          const vx: number = (ahead.x - behind.x) / 1e-3;
          const vz: number = (ahead.z - behind.z) / 1e-3;
          const theta: number = x[0]!;
          const centre: IAutoMovieVector3 = hitchAt(t);
          const reach: number = geometry.height(
            centre.y,
            geometry.ground(centre, theta, groundAt(t)),
          ).reach;
          const rate: number =
            (vx * Math.cos(theta) - vz * Math.sin(theta)) / reach;
          if (front === null) return { dx: [rate] };
          const reachRate: number =
            (geometry.height(ahead.y, groundAt(t + 5e-4)).reach -
              geometry.height(behind.y, groundAt(t - 5e-4)).reach) /
            1e-3;
          const px: number =
            vx - reachRate * Math.sin(theta) - reach * rate * Math.cos(theta);
          const pz: number =
            vz - reachRate * Math.cos(theta) + reach * rate * Math.sin(theta);
          const phi: number = x[1]!;
          return {
            dx: [
              rate,
              (px * Math.cos(phi) - pz * Math.sin(phi)) / geometry.body,
            ],
          };
        },
        x0: front === null ? [yaw] : [yaw, yaw],
        start: 0,
        end: end,
      });
    })();

    ArchetypeTowing.checkSteering(trailer, front, heading);
    const lines = new Map<string, ILine>();
    for (const line of options.lines ?? []) {
      if (line.points.length < 2)
        throw new AutoMovieArchetypeRefusal({
          kind: "parameter",
          archetype: trailer.archetype,
          axis: line.id,
          value: line.points.length,
          feasible: { kind: "range", minimum: 2, maximum: null, unit: "" },
          reason: `the line ${line.id} has ${line.points.length} points`,
          fix: "give the line its two ends at least",
        });
      if (!lines.has(line.id)) lines.set(line.id, line);
    }

    /*
     * The span owner resolves the posed endpoint before world placement.
     */
    function world(
      model: Readonly<ITowedWorldModel>,
      where: IAutoMovieTransform,
      end: AutoMovieArchetypeSpan.IEnd,
    ): IAutoMovieVector3 {
      return AutoMovieArchetypeFrame.point(
        where,
        AutoMovieArchetypeSpan.locate(
          model.archetype,
          end,
          model.parts,
          model.affordances,
        ),
      );
    }
    /*
     * Solve the current support once. Only a demanded frame or line lays its
     * geometry.
     */
    function read(
      t: number,
    ): ITowedSample<Id> & {
      leader: ISample<LeaderId, LeaderDimension>;
      full(): ISample<Id, Dimension>;
    } {
      const reading: IReading<LeaderId, LeaderDimension> | undefined = leader.read?.(
        t,
      );
      const sample: ISample<LeaderId, LeaderDimension> = reading?.sample ?? leader.at(t);
      const state: readonly number[] = heading.at(t).x;
      const theta: number = state[0]!;
      const phi: number = front === null ? theta : state[1]!;
      const point: IAutoMovieVector3 = reading === undefined
        ? hitchAt(t)
        : reading.frame(hitch).translation;
      const posed: AutoMovieArchetype<Id, Dimension> =
        options.pose?.(sample.trajectory) ?? trailer;
      const solved: ReturnType<typeof geometry.pose> = geometry.pose(
        point,
        geometry.ground(point, theta, groundAt(t)),
        theta,
        phi,
      );
      const placement: IAutoMovieTransform = solved.placement;
      const steered: AutoMovieArchetype<Id, Dimension> =
        Object.keys(solved.travels).length === 0
          ? posed
          : posed.articulate({ ...posed.state, ...solved.travels });
      const local: IAutoMovieVector3 =
        steered.affordance(coupling).frame.translation;
      const achieved: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(
        placement,
        local,
      );
      const scale: number = Math.max(
        ...[point, local, placement.translation].flatMap(
          (p: IAutoMovieVector3): number[] => [
            Math.abs(p.x),
            Math.abs(p.y),
            Math.abs(p.z),
          ],
        ),
      );
      const error: number = Math.hypot(
        achieved.x - point.x,
        achieved.y - point.y,
        achieved.z - point.z,
      );
      if (error > 64 * Number.EPSILON * scale)
        throw new AutoMovieArchetypeRefusal({
          kind: "parameter",
          archetype: trailer.archetype,
          axis: "coupling",
          value: achieved,
          feasible: null,
          reason:
            "The posed source coupling does not close on its declared supported geometry",
          fix: "Keep the source coupling on its declared axle/drawbar and preserve those frames in pose.",
        });
      function pointAt(part: ILinePoint): IAutoMovieVector3 {
        if (part.type === "leader")
          return world(sample.archetype, sample.placement, part.leader);
        if (part.type === "trailer")
          return world(steered, placement, part.trailer);
        return { ...part.held(t) };
      }
      return {
        leader: sample,
        placement,
        frame: (id: Id): IAutoMovieTransform =>
          AutoMovieArchetypeFrame.compose(
            placement,
            steered.affordance(id).frame,
          ),
        tail: (id: string): ReturnType<ITowedSample<Id>["tail"]> => {
          const line: ILine | undefined = lines.get(id);
          return line === undefined
            ? undefined
            : [pointAt(line.points.at(-2)!), pointAt(line.points.at(-1)!)];
        },
        full: (): ISample<Id, Dimension> => ({
          archetype: steered,
          placement,
          trajectory: { ...sample.trajectory, placement },
          ...(options.lines === undefined
            ? {}
            : {
                lines: options.lines.map(
                  (line: ILine): ILineState => ({
                    id: line.id,
                    radius: line.radius,
                    points: line.points.map(pointAt),
                  }),
                ),
              }),
        }),
      };
    }
    function at(t: number): ISample<Id, Dimension> {
      return read(t).full();
    }
    return {
      plan: leader.plan,
      duration: leader.duration,
      instants: leader.instants,
      at,
      readTow: (t: number): ITow<LeaderId, LeaderDimension, Id, Dimension> => {
        const sample = read(t);
        return { leader: sample.leader, trailer: sample.full() };
      },
      geometry: read,
      // A contact's frame reads the solved support only; the lines are laid by `at` alone.
      frame: (id: Id, t: number): IAutoMovieTransform =>
        read(t).frame(id),
    };
  }

  /** One element of `instants` of `IRide`. */
  export interface IRideInstant {
    /** The instant's second on the ride's clock. */
    time: number;

    /** The instant's name, from the trajectory or the support. */
    label: string;
  }

  /** One element of the `instants` argument of `along`. */
  export interface IAlongInstant {
    /** The added instant's second on the ride's clock. */
    time: number;

    /** The added instant's name, such as a crank's top dead centre. */
    label: string;
  }

  /** One element of `instants` of the `options` argument of `articulated`. */
  export interface IArticulatedOptionsInstant {
    /** The added instant's second on the ride's clock. */
    time: number;

    /** The added instant's name. */
    label: string;
  }

  /** The `options` argument of `articulated`. */
  export interface IArticulatedOptions {
    /** Instants the support adds to the trajectory's; none when absent. */
    instants?: readonly IArticulatedOptionsInstant[];

    /**
     * The model's root placement at a trajectory state and second; the trajectory
     * state's own placement when absent.
     */
    placement?: (
      state: AutoMovieArchetypeTrajectory.IState,
      t: number,
    ) => IAutoMovieTransform;
  }

  // The edits apply to every support mode, so they join the tagged options by intersection.
  /** The pose and line options of `towed`, admitted by every support mode. */
  interface ITowedEdits<Id extends string, Dimension extends string> {
    /**
     * The trailer with its current articulations at a trajectory state of the
     * leader; the trailer at rest when absent. The tow's own steering and
     * drawbar travels are applied on top.
     */
    pose?: (
      state: AutoMovieArchetypeTrajectory.IState,
    ) => AutoMovieArchetype<Id, Dimension>;

    /**
     * Lines strung between the leader and the trailer, such as driving lines,
     * each placed at every second on both models; none when absent.
     */
    lines?: readonly ILine[];
  }

  /* The posed model a line end is found on: the leader's or the trailer's. */
  interface ITowedWorldModel {
    /* The model's archetype name, which a refusal names. */
    archetype: string;

    /* The model's parts in its current pose. */
    parts: readonly IAutoMovieModelPart[];

    /* The model's contacts in its current pose. */
    affordances: readonly IAutoMovieAffordance[];
  }
}
