import {
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionConveyor,
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionHop,
  AutoMovieEngineMotionProfile,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRigidTransform,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieJoint,
  IAutoMovieMotionConveyor,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
  IAutoMovieMotionProfile,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { fixtureAdmission } from "./internal/fixtureAdmission";

/**
 * Fixture laws: an escalator or moving walkway running, a playground swing
 * pumped, a seesaw rocked, a turntable pushed, and an elevator riding its
 * trips. Each reads its installed entity's pose over film seconds.
 *
 * Every law is closed form. A conveyor's treads ride the engine's conveyor
 * (`AutoMovieEngineMotionConveyor`) at one band travel, so treads and handrails
 * never drift apart, as EN 115-1 couples them. A swing's half swings run
 * between their turning points. An elevator's car rides the seven-segment
 * S-curve (`AutoMovieEngineMotionProfile`, `jerk-limited`) between landings,
 * and its doors open and shut on the minimum-jerk profile.
 */
export namespace AutoMovieMotionFixture {
  /** A hammock with a fixed line between the two anchors. */
  export interface IHammock<Link extends string> extends Omit<
    IAutoMovieMotionFixture.ISwingProps<Link>,
    "hanger" | "start" | "pumps" | "increment"
  > {
    /** The cradle's revolute link, with its axis through both anchors. */
    hanger: Link;

    /** The first turning angle in degrees, from -15 through 15. */
    start: number;
  }

  /**
   * Sway a loaded hammock about its fixed anchor line without pumping.
   *
   * Rig the loaded cradle as a revolute link with both rope attachments on
   * its axis, and give the perpendicular distance to the occupied centre of
   * mass as `length`. The small-angle sway keeps both attachments fixed and
   * holds the first and last turning angles outside the authored span.
   *
   * @param props The installed cradle and its release angle and clock.
   * @returns The sway with `turn` cues in film seconds or a fixture refusal.
   * @see {@link swing} for the pendulum's clock and angle reader.
   * @see {@link https://github.com/google-deepmind/dm_control/blob/9a220fc061bdd180eaf318b02b2b27afeeebbab1/dm_control/suite/pendulum.xml#L16-L20 | dm_control's gravity-loaded hinge, Apache-2.0}
   */
  export function hammock<Link extends string>(
    props: IHammock<Link>,
  ): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
    const refusal: IAutoMovieMotionFixture.IFailure | null =
      fixtureAdmission.range(
        "start",
        props.start,
        -15,
        15,
        "degrees",
        props.start >= -15 && props.start <= 15,
      ) ??
      fixtureAdmission.range(
        "halves",
        props.halves,
        0,
        null,
        "",
        Number.isSafeInteger(props.halves) && props.halves >= 0,
      );
    return refusal ?? swing({ ...props, pumps: 0, increment: 0 });
  }

  /** A spring-loaded pogo stick hopping in place. */
  export interface IPogo<Link extends string> {
    /** The stick, with its model origin at the moving spring attachment. */
    entity: IAutoMovieEntity<Link>;

    /** A free prismatic tip with travel along +Y in the unrotated root frame. */
    tip: NoInfer<Link>;

    /** Film second of the first touchdown. */
    start: number;

    /** The effective rider mass and the in-place spring and support settings. */
    hop: Omit<AutoMovieEngineMotionHop.IProps, "direction" | "distance">;
  }

  /**
   * Bounce a pogo stick repeatedly against one fixed ground point.
   *
   * Put the tip at `-hop.leg` on the model's Y axis in its rest pose. The
   * pogo body drops during stance while the tip's positive prismatic travel
   * keeps its contact fixed. The spring returns to rest before flight. Each
   * touchdown, takeoff and apex uses the same film clock as the entity pose.
   *
   * @param props The stick rig, first touchdown and spring-mass settings.
   * @returns The posed stick or the original hop or fixture refusal.
   * @see {@link AutoMovieEngineMotionHop.prepare} for the spring and flight phases.
   * @see {@link https://github.com/erincatto/box2d/blob/178495ba35695aefe9c321e569d2277f06db3b90/src/prismatic_joint.c | Box2D's axial spring and joint limits, MIT}
   * @see {@link https://github.com/ethz-adrl/towr/blob/d6c6787aba07302b44cb6e19b9356abdb34be594/towr/src/monoped_gait_generator.cc | TOWR's alternating support and flight, BSD-3-Clause}
   */
  export function pogo<Link extends string>(
    props: IPogo<Link>,
  ):
    | IAutoMovieMotionFixture.ISuccess<Link>
    | IAutoMovieMotionFixture.IFailure
    | IAutoMovieEngineRefusal<AutoMovieEngineMotionHop.RefusalKind> {
    const { entity, tip, start, hop }: IPogo<Link> = props;
    const joint = entity.rig.bones.find(({ bone }) => bone === tip)?.joint;
    if (
      joint?.type !== "prismatic" ||
      joint.coupling !== undefined ||
      joint.interlock !== undefined
    )
      return {
        success: false,
        axis: "tip",
        value: tip,
        feasible: null,
        reason: "The tip requires an independent prismatic joint.",
        fix: "Name a free prismatic tip link with travel along +Y.",
      };
    const startRefusal = fixtureAdmission.range(
      "start",
      start,
      null,
      null,
      "s",
      Number.isFinite(start),
    );
    if (startRefusal !== null) return startRefusal;
    const result = AutoMovieEngineMotionHop.prepare({
      ...hop,
      direction: { x: 0, y: 0, z: 1 },
      distance: 0,
    });
    if (!result.success) return result;
    const { end, hops, instants, at, sample } = result.value;
    const { min, max } = joint.limit;
    const compression: number = hops[0]!.compression;
    const travelRefusal =
      fixtureAdmission.range("tip.limit.min", min, null, 0, "m", min <= 0) ??
      fixtureAdmission.range(
        "tip.limit.max", max, compression, null, "m", max >= compression,
      );
    if (travelRefusal !== null) return travelRefusal;
    const length: number = hop.leg;
    const endTime: number = start + end;
    const cues = instants.map(({ time, label }) => ({
      time: start + time,
      name: label,
    }));
    if (
      !Number.isFinite(endTime) ||
      cues.some(({ time }, index) => index > 0 && time <= cues[index - 1]!.time)
    )
      return {
        success: false,
        axis: "start",
        value: start,
        feasible: null,
        reason: "The placed hop cues cannot be distinguished on the film clock.",
        fix: "Use a start closer to zero.",
      };
    const local = (t: number): number => (t === endTime ? end : t - start);
    return {
      success: true,
      plan: {
        entity,
        start,
        end: endTime,
        cycles: [],
        instants: cues,
        pose: (t: number): IAutoMovieMotionPose<Link> => {
          const { frame, leg } = sample(local(t));
          return {
            root: frame.transform,
            links: {},
            travels: { [tip]: length - leg } as IAutoMovieMotionPose<Link>["travels"],
          };
        },
        rate: (t: number) => at(local(t)),
      },
    };
  }

  /**
   * Run a conveyor at its rated speed.
   *
   * The band's travel at a film second is `direction · speed · (seconds −
   * epoch)`: the band link's value, and the travel every tread rides. A tread
   * stays level. A handrail point is `offset` across and `height` above the
   * tread under it, moving with it. The plan publishes the `tread` cycle, one
   * turn per pitch of travel, and never settles. The rated speed is admitted
   * against EN 115-1: an escalator inclined at most 30 degrees runs at most
   * 0.75 m/s, one up to 35 degrees at most 0.5 m/s, and none steeper; a moving
   * walkway is inclined at most 12 degrees and runs at most 0.75 m/s (KONE,
   * Escalator planning guide, section 5.4).
   *
   * @param props The fixture, its band, speed, direction and rails.
   * @returns The running conveyor, or a refusal: a speed that is not positive
   *   or exceeds its bound, an incline past its kind's, a pitch that is not
   *   positive, a band link the rig lacks or that is not prismatic, rails that
   *   share a name, or a path with no loop.
   */
  export function conveyor<Link extends string>(
    props: IAutoMovieMotionFixture.IConveyorProps<Link>,
  ):
    | IAutoMovieMotionFixture.IConveyor<Link>
    | IAutoMovieMotionFixture.IFailure {
    const refused: IAutoMovieMotionFixture.IFailure | null =
      fixtureAdmission.prismatic(props.entity, props.band, "band") ??
      fixtureAdmission.rated(props);
    if (refused !== null) return refused;
    const names: string[] = [];
    for (const rail of props.rails ?? []) {
      if (!names.includes(rail.name)) {
        names.push(rail.name);
        continue;
      }
      return {
        success: false,
        axis: "rails",
        value: rail.name,
        feasible: null,
        reason: `two rails are named ${rail.name}`,
        fix: "name each rail once",
      };
    }
    const velocity: number = props.direction * props.speed;
    function travel(t: number): number {
      return velocity * (t - props.epoch);
    }
    const band:
      | IAutoMovieMotionConveyor.ISuccess
      | IAutoMovieMotionConveyor.IFailure =
      AutoMovieEngineMotionConveyor.prepare({
        path: props.path,
        travel,
        orientation: { type: "level" },
      });
    if (!band.success)
      return {
        success: false,
        axis: "path",
        value: props.path.length,
        feasible: null,
        reason: band.reason,
        fix: "give the band's closed path through at least two distinct vertices",
      };
    const prepared: IAutoMovieMotionConveyor.IPrepared = band.value;
    const root: IAutoMovieRigidTransform = props.placement;
    const tread: IAutoMovieMotionFixture.IConveyor["tread"] = prepareTread(
      props.placement,
      prepared,
    );
    const readers: IRailReader[] = (props.rails ?? []).map(
      (rail: IAutoMovieMotionFixture.IRail): IRailReader => ({
        name: rail.name,
        read: prepareRail(props.placement, prepared, rail),
      }),
    );
    return {
      success: true,
      plan: {
        entity: props.entity,
        start: -Infinity,
        end: Infinity,
        pose: (t: number): IAutoMovieMotionPose<Link> => ({
          root,
          links: {},
          travels: { [props.band]: travel(t) } as Partial<Record<Link, number>>,
        }),
        rate: (): null => null,
        cycles: [
          AutoMovieEngineMotionCycle.prepareFromTime({
            name: "tread",
            start: props.epoch,
            frequency: props.speed / props.pitch,
          }),
        ],
        instants: [],
      },
      tread,
      rail: (name: string): IAutoMovieMotionFixture.IConveyor["tread"] => {
        const rail: IRailReader | undefined = readers.find(
          (one: IRailReader): boolean => one.name === name,
        );
        if (rail === undefined)
          throw new Error(
            `AutoMovieMotionFixture: the conveyor has no rail ${name}`,
          );
        return rail.read;
      },
    };
  }
  /**
   * Swing a pumped playground swing.
   *
   * The seat is a simple pendulum of the hanging length to the seated centre of
   * mass, with angular frequency `ω = sqrt(g / length)`. Each half swing runs
   * from one turning point to the next on a cosine whose ends are those points,
   * `θ = (a + b) / 2 + ((a − b) / 2) cos(ω τ)`, so the seat is still at each
   * turning point and its path stays smooth while the amplitude grows. A pumped
   * half swing ends one increment wider than it began, capped at 59 degrees;
   * the rest keep their amplitude. The hanger's value is the swing angle. The
   * plan publishes the `swing` cycle, one turn per two half swings, and a
   * `turn<k>` instant at each turning point after the first.
   *
   * @param props The frame, its hanger, the pendulum and the pumping.
   * @returns The plan, or a refusal: a hanger the rig lacks or that is not
   *   revolute, a length that is not positive, a start at 60 degrees or more,
   *   or an increment outside `[0, 15)`, or more pumps than half swings.
   */
  export function swing<Link extends string>(
    props: IAutoMovieMotionFixture.ISwingProps<Link>,
  ): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
    const root: IAutoMovieRigidTransform = props.placement;
    const refused: IAutoMovieMotionFixture.IFailure | null =
      fixtureAdmission.revolute(props.entity, props.hanger, "hanger") ??
      fixtureAdmission.range(
        "length",
        props.length,
        0,
        null,
        "m",
        props.length > 0,
      ) ??
      fixtureAdmission.range(
        "start",
        props.start,
        -60,
        60,
        "degrees",
        Math.abs(props.start) < 60,
      ) ??
      fixtureAdmission.range(
        "increment",
        props.increment,
        0,
        15,
        "degrees",
        props.increment >= 0 && props.increment < 15,
      ) ??
      fixtureAdmission.range(
        "pumps",
        props.pumps,
        0,
        props.halves,
        "",
        props.pumps >= 0 && props.pumps <= props.halves,
      );
    if (refused !== null) return refused;
    const omega: number = Math.sqrt(
      AutoMovieEngineGravity.STANDARD / props.length,
    );
    const half: number = Math.PI / omega;
    const turns: number[] = [props.start];
    for (let k: number = 0; k < props.halves; ++k) {
      const amplitude: number = Math.min(
        59,
        Math.abs(turns[k]!) + (k < props.pumps ? props.increment : 0),
      );
      turns.push(turns[k]! >= 0 ? -amplitude : amplitude);
    }
    function angle(t: number): number {
      if (props.halves === 0) return props.start;
      const localTime: number = t - props.epoch;
      const k: number = Math.max(
        0,
        Math.min(props.halves - 1, Math.floor(localTime / half)),
      );
      const tau: number = Math.max(0, Math.min(half, localTime - k * half));
      const from: number = turns[k]!;
      const to: number = turns[k + 1]!;
      return (from + to) / 2 + ((from - to) / 2) * Math.cos(omega * tau);
    }
    const end: number = props.epoch + props.halves * half;
    return {
      success: true,
      plan: {
        entity: props.entity,
        start: props.epoch,
        end: end,
        pose: (t: number): IAutoMovieMotionPose<Link> => ({
          root,
          links: {},
          travels: { [props.hanger]: angle(t) } as Partial<
            Record<Link, number>
          >,
        }),
        rate: (): null => null,
        cycles:
          props.halves === 0
            ? []
            : [
                AutoMovieEngineMotionCycle.prepareFromTime({
                  name: "swing",
                  start: props.epoch,
                  end,
                  frequency: 1 / (2 * half),
                }),
              ],
        instants: turns.slice(1).map(
          (_: number, i: number): IAutoMovieMotionEntityPlan.IInstant => ({
            name: `turn${i + 1}`,
            time: props.epoch + (i + 1) * half,
          }),
        ),
      },
    };
  }

  /**
   * Rock a seesaw between its ground stops on a rider's push-off cues.
   *
   * The beam holds level until `settle`, then reaches `limit` degrees over
   * `rock` seconds. Each push-off moves it to the opposite limit in the same
   * duration. Each rock starts and ends at rest on the Flash and Hogan
   * minimum-jerk profile. The beam holds between pushes and after the last. The
   * plan publishes `release`, `landed`, then `push1`, `land1`, and so on.
   * `plan.pose(seconds).travels[beam]` is the beam angle in degrees. Use the
   * `landed` instant to cue a rider who waits for the first end to reach its
   * stop. The plan can be sampled throughout the film.
   *
   * @param props The installed fixture and the explicit release and push-off
   *   times in film seconds. An empty `pushes` list leaves the first end down.
   * @returns The plan or a refusal. On `beam`, name a revolute link. On
   *   `limit`, give a positive angle below 90 degrees whose positive and
   *   negative stops fit the joint. On `rock`, give a positive duration. On
   *   `pushes[index]`, leave at least one rock from the previous cue.
   */
  export function seesaw<Link extends string>(
    props: IAutoMovieMotionFixture.ISeesawProps<Link>,
  ): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
    const root: IAutoMovieRigidTransform = props.placement;
    const refused: IAutoMovieMotionFixture.IFailure | null =
      beamStops(props) ??
      fixtureAdmission.range(
        "rock",
        props.rock,
        0,
        null,
        "s",
        props.rock > 0,
      ) ??
      spaced(props);
    if (refused !== null) return refused;
    const { settle, rock, limit, pushes } = props;
    // Prepare each rock's starting side. A read needs only the latest rock.
    const rocks: IRock[] = [
      { start: settle, from: 0, to: limit },
      ...pushes.map((start: number, index: number): IRock => {
        const from: number = index % 2 === 0 ? limit : -limit;
        return { start, from, to: -from };
      }),
    ];
    const rocking: ReturnType<
      typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
    > = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      rocks.length,
      (index: number): number => rocks[index]!.start,
    );
    const {
      share,
    }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    function angle(t: number): number {
      const phase: IRock | undefined = rocks[rocking(t) - 1];
      if (phase === undefined) return 0;
      return (
        phase.from + (phase.to - phase.from) * share((t - phase.start) / rock)
      );
    }
    return {
      success: true,
      plan: {
        entity: props.entity,
        start: -Infinity,
        end: Infinity,
        pose: (t: number): IAutoMovieMotionPose<Link> => ({
          root,
          links: {},
          travels: { [props.beam]: angle(t) } as Partial<Record<Link, number>>,
        }),
        rate: (): null => null,
        cycles: [],
        instants: [
          { name: "release", time: settle },
          { name: "landed", time: settle + rock },
          ...pushes.flatMap(
            (at: number, k: number): IAutoMovieMotionEntityPlan.IInstant[] => [
              { name: `push${k + 1}`, time: at },
              { name: `land${k + 1}`, time: at + rock },
            ],
          ),
        ],
      },
    };
  }

  /**
   * Push a turntable through an angle profile and let it coast at release.
   *
   * The spindle holds the push's start angle beforehand and follows the profile
   * until `release`. It then keeps the release's angular rate in degrees per
   * second, with bearing friction omitted. A zero release rate holds the disc.
   * `plan.pose(seconds).travels[spindle]` is the unwrapped angle in degrees.
   * The plan publishes `push` and `release` and can be sampled throughout the
   * film.
   *
   * @param props The installed fixture, its continuous spindle, the angle
   *   profile in degrees and the release time in film seconds.
   * @returns The plan or a refusal. On `spindle`, name a continuous link. On
   *   `release`, choose a film second within the push's span, including either
   *   endpoint.
   * @throws {Error} If `AutoMovieEngineMotionProfile.prepare` from
   *   `@automovie/engine` cannot admit `push`.
   */
  export function turntable<Link extends string>(
    props: IAutoMovieMotionFixture.ITurntableProps<Link>,
  ): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
    const root: IAutoMovieRigidTransform = props.placement;
    const refused: IAutoMovieMotionFixture.IFailure | null =
      fixtureAdmission.joint(props.entity, props.spindle, "spindle", [
        "continuous",
      ]);
    if (refused !== null) return refused;
    const push: IAutoMovieMotionProfile.IPlan =
      AutoMovieEngineMotionProfile.prepare(props.push);
    const releasing: IAutoMovieMotionFixture.IFailure | null =
      fixtureAdmission.range(
        "release",
        props.release,
        push.start,
        push.end,
        "s",
        props.release >= push.start && props.release <= push.end,
      );
    if (releasing !== null) return releasing;
    // The disc keeps the angle and angular speed it had when let go.
    const released: IAutoMovieMotionProfile.IState = push.at(props.release);
    function angle(t: number): number {
      return t < props.release
        ? push.at(t).value
        : released.value + released.rate * (t - props.release);
    }
    return {
      success: true,
      plan: {
        entity: props.entity,
        start: -Infinity,
        end: Infinity,
        pose: (t: number): IAutoMovieMotionPose<Link> => ({
          root,
          links: {},
          travels: { [props.spindle]: angle(t) } as Partial<
            Record<Link, number>
          >,
        }),
        rate: (): null => null,
        cycles: [],
        instants: [
          { name: "push", time: push.start },
          { name: "release", time: props.release },
        ],
      },
    };
  }

  /**
   * Ride an elevator through its trips.
   *
   * Each trip shuts the doors from `start` over `doorTime`, then rides the car
   * from its landing to the trip's on the rated S-curve, whose end follows from
   * the distance and the caps, then opens the doors over `doorTime`; they stay
   * open until the next trip. Doors move on the minimum-jerk profile. A trip to
   * the landing the car stands at only shuts and reopens its doors. The
   * instants are `shut<k>`, `depart<k>`, `arrive<k>` and `open<k>` for the k-th
   * trip from 1.
   *
   * @param props The elevator, its landings, ride, doors and trips.
   * @returns The plan, or a refusal: a car link the rig lacks or that is not
   *   prismatic, a door link that is neither prismatic nor revolute, a landing
   *   index outside the landings, a rated cap or door time that is not
   *   positive, or a trip that starts before the previous trip's doors are
   *   open.
   */
  export function elevator<Link extends string>(
    props: IAutoMovieMotionFixture.IElevatorProps<Link>,
  ): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
    const root: IAutoMovieRigidTransform = props.placement;
    const caps: IAutoMovieMotionFixture.IFailure | null =
      fixtureAdmission.prismatic(props.entity, props.car, "car") ??
      fixtureAdmission.range(
        "rated.speed",
        props.rated.speed,
        0,
        null,
        "m/s",
        props.rated.speed > 0,
      ) ??
      fixtureAdmission.range(
        "rated.acceleration",
        props.rated.acceleration,
        0,
        null,
        "m/s^2",
        props.rated.acceleration > 0,
      ) ??
      fixtureAdmission.range(
        "rated.jerk",
        props.rated.jerk,
        0,
        null,
        "m/s^3",
        props.rated.jerk > 0,
      ) ??
      fixtureAdmission.range(
        "doorTime",
        props.doorDuration,
        0,
        null,
        "s",
        props.doorDuration > 0,
      ) ??
      fixtureAdmission.landing("landing", props.landing, props.landings.length);
    if (caps !== null) return caps;
    const initialHeight: number = props.landings[props.landing]!;
    for (const [i, door] of (props.doors ?? []).entries()) {
      const refused: IAutoMovieMotionFixture.IFailure | null =
        fixtureAdmission.slide(props.entity, door.link, `doors[${i}].link`);
      if (refused !== null) return refused;
    }
    // Plan the trips in order: each car move and its two door moves.
    const moves: IAutoMovieMotionProfile.IPlan[] = [];
    const doors: IDoorMove[] = [];
    const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
    let at: number = props.landing;
    let ready: number = -Infinity;
    for (const [i, trip] of props.trips.entries()) {
      const refused: IAutoMovieMotionFixture.IFailure | null =
        fixtureAdmission.landing(
          `trips[${i}].to`,
          trip.to,
          props.landings.length,
        ) ??
        fixtureAdmission.range(
          `trips[${i}].start`,
          trip.start,
          ready,
          null,
          "s",
          trip.start >= ready,
        );
      if (refused !== null) return refused;
      const depart: number = trip.start + props.doorDuration;
      const move: IAutoMovieMotionProfile.IPlan =
        AutoMovieEngineMotionProfile.prepare({
          type: "jerk-limited",
          from: props.landings[at]!,
          to: props.landings[trip.to]!,
          start: depart,
          rate: props.rated.speed,
          acceleration: props.rated.acceleration,
          jerk: props.rated.jerk,
        });
      moves.push(move);
      doors.push(
        { start: trip.start, opening: false },
        { start: move.end, opening: true },
      );
      const k: number = i + 1;
      instants.push(
        { name: `shut${k}`, time: trip.start },
        { name: `depart${k}`, time: depart },
        { name: `arrive${k}`, time: move.end },
        { name: `open${k}`, time: move.end + props.doorDuration },
      );
      at = trip.to;
      ready = move.end + props.doorDuration;
    }
    const driving: ReturnType<
      typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
    > = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      moves.length,
      (index: number): number => moves[index]!.start,
    );
    const shutting: ReturnType<
      typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
    > = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      doors.length,
      (index: number): number => doors[index]!.start,
    );
    function car(t: number): number {
      return moves[driving(t) - 1]?.at(t).value ?? initialHeight;
    }
    const doorShare: (start: number, t: number) => number = prepareDoorShare(
      props.doorDuration,
    );
    function door(t: number): number {
      const move: IDoorMove | undefined = doors[shutting(t) - 1];
      if (move === undefined) return 0;
      const share: number = doorShare(move.start, t);
      return move.opening ? share : 1 - share;
    }
    const last: number = props.trips.length === 0 ? -Infinity : ready;
    return {
      success: true,
      plan: {
        entity: props.entity,
        start: props.trips[0]?.start ?? -Infinity,
        end: last,
        pose: (t: number): IAutoMovieMotionPose<Link> => {
          const travels: Partial<Record<Link, number>> = {};
          travels[props.car] = car(t);
          const share: number = door(t);
          for (const each of props.doors ?? [])
            travels[each.link] = share * each.open;
          return { root, links: {}, travels };
        },
        rate: (): null => null,
        cycles: [],
        instants,
      },
    };
  }
}

/* A conveyor rail by its name and the reader of its place. */
interface IRailReader {
  name: string;
  read: IAutoMovieMotionFixture.IConveyor["tread"];
}

/*
 * Prepare the tread at a station of the band.
 * Parameter placement: The fixture's placement.
 * Parameter prepared: The band's prepared frames.
 * Returns: The reader of the tread's place by a station and a second.
 */
function prepareTread(
  placement: IAutoMovieRigidTransform,
  prepared: IAutoMovieMotionConveyor.IPrepared,
): IAutoMovieMotionFixture.IConveyor["tread"] {
  const point: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.preparePoint(placement);
  return (station: number) => {
    const frame = prepared.frame(station);
    return (t: number): IAutoMovieRigidTransform => ({
      position: point(frame(t).translation),
      rotation: placement.rotation,
    });
  };
}

/*
 * Prepare the handrail point over the tread at a station.
 * Parameter placement: The fixture's placement.
 * Parameter prepared: The band's prepared frames.
 * Parameter rail: The rail's offset across and height above the tread.
 * Returns: The reader of the rail's place by a station and a second.
 */
function prepareRail(
  placement: IAutoMovieRigidTransform,
  prepared: IAutoMovieMotionConveyor.IPrepared,
  rail: IAutoMovieMotionFixture.IRail,
): IAutoMovieMotionFixture.IConveyor["tread"] {
  const point: ReturnType<typeof AutoMovieEngineRigidTransform.preparePoint> =
    AutoMovieEngineRigidTransform.preparePoint(placement);
  const { offset, height }: IAutoMovieMotionFixture.IRail = rail;
  return (station: number) => {
    const frame = prepared.frame(station);
    return (t: number): IAutoMovieRigidTransform => {
      const under: IAutoMovieVector3 = frame(t).translation;
      return {
        position: point({
          x: under.x + offset,
          y: under.y + height,
          z: under.z,
        }),
        rotation: placement.rotation,
      };
    };
  };
}

/* One timed swing of the beam, in degrees. */
interface IRock {
  start: number;
  from: number;
  to: number;
}

/* Both ground stops must lie inside the beam's admitted rotation. */
function beamStops<Link extends string>(
  props: IAutoMovieMotionFixture.ISeesawProps<Link>,
): IAutoMovieMotionFixture.IFailure | null {
  const beam: IAutoMovieJoint | undefined = props.entity.rig.bones.find(
    (bone: (typeof props.entity.rig.bones)[number]): boolean =>
      bone.bone === props.beam,
  )?.joint;
  if (beam?.type !== "revolute")
    return fixtureAdmission.revolute(props.entity, props.beam, "beam");
  const maximum: number = Math.max(
    0,
    Math.min(90, -beam.limit.min, beam.limit.max),
  );
  return fixtureAdmission.range(
    "limit",
    props.limit,
    0,
    maximum,
    "degrees",
    props.limit > 0 && props.limit < 90 && props.limit <= maximum,
  );
}

/*
 * A push-off that starts before the previous rock has landed.
 */
function spaced<Link extends string>(
  props: IAutoMovieMotionFixture.ISeesawProps<Link>,
): IAutoMovieMotionFixture.IFailure | null {
  for (let k: number = 0; k < props.pushes.length; ++k) {
    const before: number = k === 0 ? props.settle : props.pushes[k - 1]!;
    const at: number = props.pushes[k]!;
    if (at >= before + props.rock) continue;
    return {
      success: false,
      axis: `pushes[${k}]`,
      value: at,
      feasible: {
        type: "range",
        minimum: before + props.rock,
        maximum: null,
        unit: "s",
      },
      reason: `push-off ${k + 1} at ${at} s starts before the previous rock lands at ${before + props.rock} s`,
      fix: "space the push-offs at least one rock apart, the first one rock after the release",
    };
  }
  return null;
}

/* A close or open command on the elevator's clock. */
interface IDoorMove {
  start: number;
  opening: boolean;
}

/*
 * A door's share of the way from one state to the other over its time, held
 * outside it, on the minimum-jerk profile (Flash and Hogan 1985).
 */
function prepareDoorShare(
  duration: number,
): (start: number, t: number) => number {
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (start: number, t: number): number => share((t - start) / duration);
}
