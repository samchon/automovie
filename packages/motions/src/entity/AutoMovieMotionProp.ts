import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionCycle,
  AutoMovieEngineMotionProfile,
  AutoMovieEnginePhysicalProp,
  AutoMovieEngineWind,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieArticulatedRigReader,
  IAutoMovieEntity,
  IAutoMovieMotionCycle,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionHumanBilliards,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBowling,
  IAutoMovieMotionHumanPrecisionDeck,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSheath,
  IAutoMovieMotionHumanWaterPolo,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionProfile,
  IAutoMovieMotionProp,
  IAutoMovieRigidTransform,
  IAutoMovieWind,
} from "@automovie/interface";

import { bakeDeck } from "./internal/bakeDeck";
import { bindEntityRootMotion } from "./internal/bindEntityRootMotion";
import { hangProp } from "./internal/hangProp";
import { prepareMonotoneInverse } from "./internal/monotoneInverse";
import { readGoals } from "./internal/readGoals";
import { readPocketed } from "./internal/readPocketed";
import { readToppled } from "./internal/readToppled";
import { sheatheProp } from "./internal/sheatheProp";

/**
 * Prop laws: an entity's own joint movements, such as a door shutting on its
 * closer, a lid lifted, a trebuchet's arm swinging when its pin is pulled or a
 * cannon's barrel recoiling, as the entity's pose over film seconds.
 *
 * Every move is one of the engine's closed profiles
 * (`AutoMovieEngineMotionProfile`): minimum-jerk for a part moved by hand
 * (Flash and Hogan 1985), trapezoid or jerk-limited for a driven part, a
 * critically damped closer, or an exact pendulum at any amplitude by the Jacobi
 * elliptic functions.
 */
export namespace AutoMovieMotionProp {
  /** A rigid entity and the physical inputs for moving its root. */
  export interface IRootMotion<Link extends string, Motion> {
    /** The displayed prop, placed by the physical plan's root frame. */
    entity: IAutoMovieEntity<Link>;

    /** The selected kernel's inputs on the film clock. */
    motion: Motion;
  }

  /** A placed prop plan or the physical kernel's original refusal. */
  export type IRootResult<Link extends string> =
    | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
    | IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProp.RefusalKind>;

  /**
   * Stage a rolling ball, barrel or wheel over its declared support.
   *
   * The prop origin is at the roll centre. The physical plan supplies any
   * `rolling` and `rest` cues and holds the final pose after its end.
   *
   * @param props The entity and the centre, surface and release inputs.
   * @returns The entity plan or the unchanged support or roll refusal.
   * @see AutoMovieEnginePhysicalProp.roll
   */
  export function roll<Link extends string>(
    props: IRootMotion<Link, AutoMovieEnginePhysicalProp.IRoll>,
  ): IRootResult<Link> {
    const roll: ReturnType<typeof AutoMovieEnginePhysicalProp.roll> =
      AutoMovieEnginePhysicalProp.roll(props.motion);
    return roll.success ? bindEntityRootMotion(props.entity, roll.value) : roll;
  }

  /**
   * Stage a released prop sliding along a plane with its orientation held.
   *
   * The movement publishes `rest` if the prop comes to a permanent stop.
   * The plan keeps that endpoint, including when it falls outside the
   * requested slide window.
   *
   * @param props The entity and the release frame, velocity and surface.
   * @returns The entity plan or the unchanged slide refusal.
   * @see AutoMovieEnginePhysicalProp.slide
   */
  export function slide<Link extends string>(
    props: IRootMotion<Link, AutoMovieEnginePhysicalProp.ISlide>,
  ): IRootResult<Link> {
    const slide: ReturnType<typeof AutoMovieEnginePhysicalProp.slide> =
      AutoMovieEnginePhysicalProp.slide(props.motion);
    return slide.success ? bindEntityRootMotion(props.entity, slide.value) : slide;
  }

  /**
   * Stage a coin or disc precessing on its rim.
   *
   * Place the prop's centre at its rig origin and align its disc axis with
   * local +Y. The physical plan publishes `flat` when the disc settles.
   *
   * @param props The entity and its disc, tilt and support inputs.
   * @returns The entity plan or the unchanged spin-down refusal.
   * @see AutoMovieEnginePhysicalProp.spinDown
   */
  export function spinDown<Link extends string>(
    props: IRootMotion<Link, AutoMovieEnginePhysicalProp.ISpinDown>,
  ): IRootResult<Link> {
    const spin: ReturnType<typeof AutoMovieEnginePhysicalProp.spinDown> =
      AutoMovieEnginePhysicalProp.spinDown(props.motion);
    return spin.success ? bindEntityRootMotion(props.entity, spin.value) : spin;
  }

  /**
   * Stage a leaf, card or sheet of paper falling from a release frame.
   *
   * Align the chord with local +X and the span with +Z. The generated
   * `landing` cue marks the first ground contact and the end of the descent.
   *
   * @param props The entity and the plate, release and air inputs.
   * @returns The entity plan or the unchanged flutter refusal.
   * @see AutoMovieEnginePhysicalProp.flutter
   */
  export function flutter<Link extends string>(
    props: IRootMotion<Link, AutoMovieEnginePhysicalProp.IFlutter>,
  ): IRootResult<Link> {
    const fall: ReturnType<typeof AutoMovieEnginePhysicalProp.flutter> =
      AutoMovieEnginePhysicalProp.flutter(props.motion);
    return fall.success ? bindEntityRootMotion(props.entity, fall.value) : fall;
  }

  /** A falling plate-shaped prop in the shot's authored wind. */
  export interface IWindFlutter<Link extends string> extends IRootMotion<
    Link,
    Omit<AutoMovieEnginePhysicalProp.IFlutter, "wind">
  > {
    /** The world wind, with optional shear and seeded gusts. */
    wind: IAutoMovieWind;
  }

  /**
   * Stage a falling leaf, card or sheet in the shot's wind field.
   *
   * Prepare the wind once and use its world position and film-second reader
   * throughout the fall. The displayed plan retains the fall's `landing` cue.
   *
   * @param props The entity, plate and release, and the shot's wind.
   * @returns The plan or the original wind or fall refusal.
   * @see AutoMovieEngineWind.prepare
   * @see flutter
   */
  export function flutterInWind<Link extends string>(
    props: IWindFlutter<Link>,
  ): IRootResult<Link> | IAutoMovieEngineRefusal<AutoMovieEngineWind.RefusalKind> {
    const { entity, motion, wind }: IWindFlutter<Link> = props;
    const field: ReturnType<typeof AutoMovieEngineWind.prepare> =
      AutoMovieEngineWind.prepare(wind);
    return field.success
      ? flutter({ entity, motion: { ...motion, wind: field.value.at } })
      : field;
  }

  /** One branch placed in the wind on the film clock. */
  export interface IVegetation {
    /** The branch's world placement and material. */
    branch: AutoMovieEngineWind.IBranch;

    /** The mean wind and any shear or seeded gusts for the shot. */
    wind: IAutoMovieWind;
  }

  /**
   * Stage a branch, stalk or blade of grass bending in the shot's wind.
   *
   * Read the result in film seconds. It supplies the world bend axis,
   * the tip offset in metres and the local turn in degrees at any fraction
   * of the branch length. Reuse the wind seed for adjoining shots.
   *
   * @param props The placed branch and the shot's wind.
   * @returns The prepared bend or the original wind or branch refusal.
   * @see AutoMovieEngineWind.prepare
   * @see AutoMovieEngineWind.sway
   */
  export function vegetation(
    props: IVegetation,
  ): ReturnType<typeof AutoMovieEngineWind.sway> {
    const wind: ReturnType<typeof AutoMovieEngineWind.prepare> =
      AutoMovieEngineWind.prepare(props.wind);
    return wind.success ? AutoMovieEngineWind.sway(props.branch, wind.value) : wind;
  }

  /**
   * Plan an entity's own joint movements.
   *
   * A link's value is its latest-begun track's profile at the second, with ties
   * going to the last authored track. It holds the first track's first value
   * before any track begins. A link with no track is absent from the pose. Each
   * pendulum track publishes a `swing:<link>` cycle at its exact period. A
   * track's `launch` value is published as `launch:<link>` at the first second
   * the profile reaches it: within its move, or within its first half swing for
   * a pendulum. The plan runs from the earliest track's start to the latest's
   * end, infinite when a closer or pendulum never settles.
   *
   * @param props The entity, its placement and its tracks. Before planning, the
   *   rig admits every pose the tracks reach: no joint past its limit, no
   *   interlocked joint off its rest while the joint that holds it lies outside
   *   its free range (a door hinged open while its bolt is out), no coupled
   *   joint driven but through a reversible coupling. A door is opened by first
   *   turning its key and then swinging its leaf, each on its own track.
   * @returns The plan, or a refusal: no track, a link the rig lacks or that is
   *   not a revolute, continuous or prismatic joint, a track that begins before
   *   the track of its link before it ends, one that does not begin at the
   *   value that track ends at, or a pose the rig refuses, at its second.
   * @throws {Error} As `AutoMovieEngineMotionProfile.prepare` refuses a
   *   profile's own figures.
   */
  export function articulate<Link extends string>(
    props: IAutoMovieMotionProp.IArticulateProps<Link>,
  ): IAutoMovieMotionProp.ISuccess<Link> | IAutoMovieMotionProp.IFailure {
    if (props.tracks.length === 0)
      return {
        success: false,
        axis: "tracks",
        value: 0,
        feasible: { type: "range", minimum: 1, maximum: null, unit: "" },
        reason: "no joint is moved",
        fix: "give at least one track",
      };
    // Each moved link's tracks, in the order the links first appear.
    const moved: IMoved<Link>[] = [];
    const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
    const cycles: IAutoMovieMotionCycle[] = [];
    for (const [i, track] of props.tracks.entries()) {
      const type: string | undefined = props.entity.rig.bones.find(
        (bone: (typeof props.entity.rig.bones)[number]): boolean =>
          bone.bone === track.link,
      )?.joint.type;
      if (
        type === undefined ||
        (type !== "revolute" && type !== "continuous" && type !== "prismatic")
      )
        return {
          success: false,
          axis: `tracks[${i}].link`,
          value: track.link,
          feasible: null,
          reason:
            type === undefined
              ? `the rig has no link ${track.link}`
              : `the link ${track.link} is a ${type} joint, not one degree of freedom`,
          fix: "name a revolute, continuous or prismatic link of the rig",
        };
      // A pendulum's one prepared plan carries its period.
      const pendulum: AutoMovieEngineMotionProfile.IPendulumPlan | undefined =
        track.profile.type === "pendulum"
          ? AutoMovieEngineMotionProfile.prepare(track.profile)
          : undefined;
      const plan: IAutoMovieMotionProfile.IPlan =
        pendulum ?? AutoMovieEngineMotionProfile.prepare(track.profile);
      const known: IMoved<Link> | undefined = moved.find(
        ({ link }: IMoved<Link>): boolean => link === track.link,
      );
      const tracks: IMoved<Link> = known ?? { link: track.link, list: [] };
      const list: IPlanned[] = tracks.list;
      const previous: IPlanned | undefined = list.at(-1);
      if (previous !== undefined) {
        const last: number = previous.plan.at(previous.plan.end).value;
        if (plan.start < previous.plan.end)
          return {
            success: false,
            axis: `tracks[${i}].profile.start`,
            value: plan.start,
            feasible: {
              type: "range",
              minimum: previous.plan.end,
              maximum: null,
              unit: "s",
            },
            reason: `the track begins before ${track.link}'s track before it ends`,
            fix: "begin each track of a link after the one before it ends",
          };
        const first: number = plan.at(plan.start).value;
        if (Math.abs(first - last) > JOIN * Math.max(1, Math.abs(last)))
          return {
            success: false,
            axis: `tracks[${i}].profile`,
            value: first,
            feasible: { type: "range", minimum: last, maximum: last, unit: "" },
            reason: `the track begins at ${first}, not where ${track.link}'s track before it ends, ${last}`,
            fix: "begin each track at the value the one before it ends at",
          };
      }
      list.push({
        start: plan.start,
        plan,
        profile: track.profile,
        period: pendulum?.period,
      });
      if (known === undefined) moved.push(tracks);
      if (pendulum !== undefined)
        cycles.push(
          AutoMovieEngineMotionCycle.prepareFromTime({
            name: `swing:${track.link}`,
            start: plan.start,
            frequency: 1 / pendulum.period,
          }),
        );
      if (track.launch !== undefined) {
        const t: number = launch(
          track.profile,
          plan,
          pendulum?.period,
          track.launch,
        );
        if (t !== Infinity)
          instants.push({ name: `launch:${track.link}`, time: t });
      }
    }
    const plans: IAutoMovieMotionProfile.IPlan[] = moved.flatMap(
      ({ list }: IMoved<Link>): IAutoMovieMotionProfile.IPlan[] =>
        list.map(
          (entry: IPlanned): IAutoMovieMotionProfile.IPlan => entry.plan,
        ),
    );
    // The track each moved link is on, found by the track starts once its list
    // is whole.
    const onTrack: ReturnType<
      typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
    >[] = moved.map(
      ({ list }: IMoved<Link>): ((t: number) => number) =>
        AutoMovieEngineKeyframeSearch.prepareFirstAfter(
          list.length,
          (index: number): number => list[index]!.start,
        ),
    );
    // Each moved link's value at a second, in the order of `moved`.
    function valuesAt(t: number): number[] {
      return moved.map(({ list }: IMoved<Link>, k: number): number => {
        const chosen: IPlanned = list[onTrack[k]!(t) - 1] ?? list[0]!;
        return chosen.plan.at(t).value;
      });
    }
    function travelsAt(t: number): Partial<Record<Link, number>> {
      const values: number[] = valuesAt(t);
      const travels: Partial<Record<Link, number>> = {};
      for (let i: number = 0; i < moved.length; ++i)
        travels[moved[i]!.link] = values[i]!;
      return travels;
    }

    // The rig admits every planned pose: no joint past its limit, no
    // interlocked joint off its rest while its holder is outside its free
    // range, no coupled joint driven but through a reversible coupling. Each
    // profile moves one way between its link's track ends, so the poses are
    // read at every track's ends and on an even grid between consecutive ones.
    const rig: IAutoMovieArticulatedRigReader<Link> =
      AutoMovieEngineKinematics.prepareArticulatedRig(props.entity.rig);
    // Where each rig bone's value stands among the moved links, or none.
    const slots: number[] = props.entity.rig.bones.map(
      (bone: (typeof props.entity.rig.bones)[number]): number =>
        moved.findIndex(({ link }: IMoved<Link>): boolean => link === bone.bone),
    );
    const whole: IAutoMovieArticulatedRigReader.IDemand = rig.demand();
    // The places of the moved links' values, in the rig's order.
    const order: number[] = slots.flatMap((slot: number, at: number): number[] =>
      slot < 0 ? [] : [at],
    );
    // The track ends once each, in time order.
    const ends: number[] = moved
      .flatMap(({ list }: IMoved<Link>): number[] =>
        list.flatMap((entry: IPlanned): number[] => [
          entry.plan.start,
          settled(entry),
        ]),
      )
      .sort((a: number, b: number): number => a - b);
    const breaks: number[] = ends.filter(
      (value: number, at: number): boolean => at === 0 || value !== ends[at - 1],
    );
    for (let k: number = 0; k < breaks.length; ++k) {
      const span: { start: number; end: number } = {
        start: breaks[k]!,
        end: breaks[k + 1] ?? breaks[k]!,
      };
      const pieces: number = span.end > span.start ? GRID : 1;
      for (let step: number = 0; step < pieces; ++step) {
        const t: number =
          span.start + ((span.end - span.start) * step) / pieces;
        const values: number[] = valuesAt(t);
        try {
          whole.read(
            undefined,
            undefined,
            slots.map((slot: number): number | undefined =>
              slot < 0 ? undefined : values[slot],
            ),
            order,
          );
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          return {
            success: false,
            axis: "tracks",
            value: t,
            feasible: null,
            reason: `the rig refuses the pose at ${t} s: ${error.message}`,
            fix: "keep each joint within its limit, unlock an interlocked joint before moving it, and drive a coupled joint through its leader",
          };
        }
      }
    }
    return {
      success: true,
      plan: {
        entity: props.entity,
        start: Math.min(
          ...plans.map((p: IAutoMovieMotionProfile.IPlan): number => p.start),
        ),
        end: Math.max(
          ...plans.map((p: IAutoMovieMotionProfile.IPlan): number => p.end),
        ),
        pose: (t: number): IAutoMovieMotionPose<Link> => ({
          root: {
            position: { ...props.placement.position },
            rotation: { ...props.placement.rotation },
          },
          links: {},
          travels: travelsAt(t),
        }),
        rate: (): null => null,
        cycles,
        instants: instants.sort(
          (
            a: IAutoMovieMotionEntityPlan.IInstant,
            b: IAutoMovieMotionEntityPlan.IInstant,
          ): number => a.time - b.time,
        ),
      },
    };
  }

  /**
   * Bake a released ball on its playing surface and what it does to loose
   * targets: a bowling ball on the lane and its pins, a cue ball and its object
   * balls, a putt on the green.
   *
   * Use it after the performer's release, with the ball's displayed pose and
   * velocity, and show the props from the returned cache with its film second
   * offset. For a flight that meets nothing, use the performance's launch.
   *
   * The bodies are one rigid simulation at 120 Hz, so contact order and target
   * motion follow the profiles and materials given. Skill and seed change
   * nothing.
   *
   * @param input The release, the fixed surface, the placed targets and the
   *   simulated extent.
   * @returns The replay of every body and the first target the ball strikes, if
   *   any.
   * @throws {RangeError} For a duration that is not whole 120 Hz intervals
   *   inside its step budget, a negative release and a body of more than one
   *   segment: correct the duration, the release or the profile.
   */
  export function bake(
    input: IAutoMovieMotionHumanPrecisionDeck,
  ): Promise<IAutoMovieMotionHumanPrecisionDeck.IResult> {
    return bakeDeck(input);
  }

  /**
   * Read the pins a baked delivery leaves down: the bowling score of one ball.
   *
   * A pin is down when its axis leans past the angle at which its centre of
   * mass passes over the rim of its base at the cache's end; one moved but
   * standing is not (USBC). Use {@link pocketed} for balls dropped. Skill and
   * seed change nothing.
   *
   * @param props The placed pins, each upright on its base with +Y along its
   *   axis, and the baked deck.
   * @returns The ids of the pins down, in rack order.
   * @throws {RangeError} For a pin with no hull base below its centre of mass or
   *   one the cache lacks: give the pin its hull and bake it with the deck.
   */
  export function toppled(
    props: IAutoMovieMotionHumanBowling.IReadPinfall,
  ): string[] {
    return readToppled(props);
  }

  /**
   * Read the balls a baked shot drops into a pocket or a cup.
   *
   * A ball is credited at the first cache frame where the whole of it is below
   * the bed, to the mouth whose reach holds it then; one that falls elsewhere
   * left the table and is not credited. Use {@link toppled} for pins. Skill and
   * seed change nothing.
   *
   * @param props The balls, each one rigid sphere about its centre of mass, the
   *   mouths at bed height and the baked shot.
   * @returns The pocketed balls in the order they drop; empty when none does.
   * @throws {RangeError} For a ball with no sphere, no mouth, or a ball the cache
   *   lacks: give the sphere, a mouth, or bake the ball with the deck.
   */
  export function pocketed(
    props: IAutoMovieMotionHumanBilliards.IReadPocketed,
  ): IAutoMovieMotionHumanPrecisionDeck.IPocketed[] {
    return readPocketed(props);
  }

  /**
   * Read the direct goals one ball scores in a placed film.
   *
   * The fixed goal's `mouth` aperture is level, its origin on the sill and its
   * +Z toward the field. A drag-free spherical flight scores when it comes from
   * the field and the whole sphere passes inside the mouth before the flight
   * ends, is caught or is thrown again. Skill and seed change nothing.
   *
   * @param props The film, the ball and the fixed goal.
   * @returns The goals in flight order, each at the second the ball clears the
   *   plane.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `goal` for a movable
   *   goal or a mouth without positive dimensions or a level frame: fix the goal
   *   with its mouth facing the field.
   */
  export function goals(
    props: IAutoMovieMotionHumanWaterPolo.IGoal,
  ): readonly IAutoMovieMotionHumanWaterPolo.ICue[] {
    return readGoals(props);
  }

  /**
   * Seat a blade in a carrier and derive the line it is drawn and returned
   * along: a sword in its scabbard, a knife in its sheath.
   *
   * Use it to stage the two props, then draw and return the blade along the
   * carrier's own slider. The carrier may be worn or placed, upright or canted.
   * Use {@link hang} for where a worn carrier hangs.
   *
   * The seat is the mouth turned so the blade's +Y runs in; the entry lies out
   * along the mouth's +Y by the blade's reach and `clearance`. Skill and seed
   * change nothing.
   *
   * @param carrier The carrier, declaring the mouth.
   * @param blade The free blade, declaring its tip on its own +Y and its handle.
   * @param params The affordance ids and the drawn clearance, metres.
   * @returns The carrier with the seat, entry, slider and guide, the blade
   *   mounted on the seat, and the staged ids.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `mouth`, `tip` or
   *   `handle` a prop lacks, or a tip off the blade's +Y: name one it has.
   *   `parameter` on `clearance` that is not positive, and on `blade` for one
   *   already worn, mounted, moving or fixed: give a free blade.
   */
  export function sheathe(
    carrier: IAutoMovieMotionHumanProp,
    blade: IAutoMovieMotionHumanProp,
    params: IAutoMovieMotionHumanSheath.IParams,
  ): IAutoMovieMotionHumanSheath.IStaging {
    return sheatheProp(carrier, blade, params);
  }

  /**
   * Where a carrier hangs at its wearer's hip, read from that wearer's own
   * body, so one authored hang fits a narrow and a broad pelvis alike.
   *
   * The mouth stands on the belt line, out to the side turned ahead, beyond the
   * pelvis's colliders by the room. Use the result as the prop's `worn` frame.
   * Skill and seed change nothing. No refusal.
   *
   * @param body The wearer.
   * @param hang The hip, the belt line, the direction, the room, the carrier's
   *   mouth and its turn.
   * @returns The carrier's frame in the hips' posed frame.
   */
  export function hang(
    body: Pick<IAutoMovieMotionHumanBody, "profile">,
    hang: IAutoMovieMotionHumanSheath.IHang,
  ): IAutoMovieRigidTransform {
    return hangProp(body, hang);
  }
}

/* One planned track and the profile it plans. */
interface IPlanned {
  start: number;
  plan: IAutoMovieMotionProfile.IPlan;
  profile: IAutoMovieMotionProfile;

  /* A pendulum's period, seconds. */
  period: number | undefined;
}

/* Poses read between consecutive track ends. */
const GRID: number = 32;

/*
 * The second a profile's value has settled for the rig's check: its end, or
 * for a closer that never settles the second `e^-64` of its way is left, and
 * for a pendulum one whole period, after which it repeats.
 */
function settled(entry: IPlanned): number {
  const { profile, plan }: IPlanned = entry;
  if (profile.type === "pendulum") return plan.start + entry.period!;
  if (profile.type === "damped")
    return plan.start + 64 / (2 * Math.PI * profile.frequency);
  return plan.end;
}

/*
 * The relative tolerance of a join between a link's tracks: the profiles land
 * on their end values to rounding, so a join is exact to a few ulps.
 */
const JOIN: number = 1e-9;

/*
 * The first second a profile reaches a value, inside the window where it moves
 * one way: its whole move, or a pendulum's first half swing.
 */
function launch(
  profile: IAutoMovieMotionProfile,
  plan: IAutoMovieMotionProfile.IPlan,
  period: number | undefined,
  value: number,
): number {
  const end: number =
    profile.type === "pendulum"
      ? plan.start + period! / 2
      : profile.type === "damped"
        ? // e^-64 of the way left: the closer has reached the value or never will.
          plan.start + 64 / (2 * Math.PI * profile.frequency)
        : plan.end;
  const first: number = plan.at(plan.start).value;
  const last: number = plan.at(end).value;
  // Measured along the direction the value moves, the profile never falls.
  const sign: number = last >= first ? 1 : -1;
  return prepareMonotoneInverse(
    (t: number): number => sign * plan.at(t).value,
    plan.start,
    end,
  )(sign * value);
}

/*
 * A moved link and its tracks in time order.
 */
interface IMoved<Link extends string> {
  link: Link;
  list: IPlanned[];
}
