import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { createArchetypeError } from "../internal/seeded-parameters/createArchetypeError";
import { AutoMovieArchetypeRide } from "../core/AutoMovieArchetypeRide";
import { prepareSlackEquineHarness } from "../internal/equine-equipment/prepareSlackEquineHarness";
import { prepareArchetypeOperation } from "../internal/seeded-parameters/prepareArchetypeOperation";
import type { ArchetypeTowingGround } from "../internal/towing-geometry/ArchetypeTowingGround";
import type { IArchetypeTowingPlane } from "../internal/towing-geometry/IArchetypeTowingPlane";
import { requireSingleAxleArchetypeTowing } from "../internal/towing-geometry/requireSingleAxleArchetypeTowing";
import { AutoMovieArchetypeCart } from "../vehicles/AutoMovieArchetypeCart";
import { type AutoMovieArchetypeEquine } from "./AutoMovieArchetypeEquine";
import type { AutoMovieArchetypeEquineDraftPlan } from "./AutoMovieArchetypeEquineDraftPlan";
import { AutoMovieArchetypeQuadruped } from "./AutoMovieArchetypeQuadruped";
import { AutoMovieArchetypeQuadrupedFooting } from "./AutoMovieArchetypeQuadrupedFooting";
import { readArchetypeOperation } from "../internal/seeded-parameters/readArchetypeOperation";

type Take = AutoMovieArchetypeEquineDraftPlan.ITake<
  AutoMovieArchetypeEquine.Affordance, AutoMovieArchetypeEquine.Dimension,
  AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension
>;
type Prefix = AutoMovieArchetypeEquineDraftPlan.IPrefix<
  AutoMovieArchetypeEquine.Affordance, AutoMovieArchetypeEquine.Dimension,
  AutoMovieArchetypeCart.Affordance, AutoMovieArchetypeCart.Dimension
>;

/** Operations for putting a harnessed horse to a fitted cart. */
export namespace AutoMovieArchetypeEquineDraft {
  /**
   * Build the coupled take and its authored trace states.
   *
   * @param horse A horse in harness tack.
   * @param cart A cart built for that horse.
   * @param params The trajectory stages, durations and optional footing.
   * @returns The take or findings about harness fit, stage values, ride or towing.
   */
  export function create(
    horse: AutoMovieArchetype<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    >,
    cart: AutoMovieArchetype<
      AutoMovieArchetypeCart.Affordance,
      AutoMovieArchetypeCart.Dimension
    >,
    params: AutoMovieArchetypeEquineDraftPlan.IParams,
  ): IAutoMovieResult<Take, IAutoMovieArchetypeError, Prefix | null> {
    const prepared = prepareArchetypeOperation(() => equineDraft(horse, cart, params));
    return prepared.success ? prepared.value : prepared;
  }
}

/*
 * Points a slack trace is laid through, ends included.
 */
const SAG_POINTS: number = 9;
/*
 * A harnessed horse put to a two-wheeled cart, drawing it and taken out again,
 * on one film clock: it backs between the parked cart's shafts, stands while
 * the traces are hooked, draws the cart through the authored legs, brakes into
 * the breeching to a stop, stands while the traces are unhooked, and walks out
 * of the shafts, leaving the cart standing.
 *
 * The horse is the ordinary ride (`AutoMovieArchetypeHorseRide.ride`) on one trajectory: a rein-back of
 * `approach` metres pausing `connect` seconds, the `pull` legs at `cruise`
 * ending in a stop that pauses `release` seconds, and the `depart` legs. The
 * cart is the existing vehicle contract (`AutoMovieArchetypeCart.create`,
 * `AutoMovieArchetypeCart.towing`, `AutoMovieArchetypeCart.lines`,
 * `AutoMovieArchetypeRide.towed`), towed by the horse's
 * `hitch` while the horse stands in the shafts, from the end of the approach to
 * the start of the walk out; before and after, it stands at the coupled pose of
 * those two seconds, so the parked cart is exactly where the hitch meets its
 * coupling. With `footing` the horse walks the authored planes and the cart's
 * wheels stand on the plane under their axle (the towed ride's `ground`);
 * without it the ground is level Y=0 and a graded leg is refused. The towing
 * clock runs only over the coupled interval, so the cart's heading integrates
 * only while it is drawn.
 *
 * The traces' visible states are authored by stage: detached while backing in
 * and after unhooking; hanging slack while hooked at a stand and while the
 * horse brakes, when the breeching rather than the collar holds the cart back
 * (the harness's breeching); drawn straight between the collar's
 * points of draft and the single tree's ends while the horse pulls. Each trace
 * keeps its taut length: straight while its chord reaches it and hanging on the
 * catenary of that length whenever the chord closes. The polyline's arc
 * stays within one millimetre of the curve's length. The driving
 * lines are laid while the horse stands in the shafts.
 * @param horse A horse in `harness` tack.
 * @param cart A `cart` kind built for that horse.
 * @param params The trajectory stages, their durations and optional footing.
 * @returns The take.
 * For a horse without the harness's hitch,
 * a cart whose coupling or single tree does not fit the horse's hitch and
 * points of draft, nonpositive stage values, and as the ride and the towing
 * refuse.
 */
function equineDraft(
  horse: AutoMovieArchetype<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >,
  cart: AutoMovieArchetype<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  params: AutoMovieArchetypeEquineDraftPlan.IParams,
): IAutoMovieResult<Take, IAutoMovieArchetypeError, Prefix | null> {
  type HorseSample = AutoMovieArchetypeRide.ISample<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  >;
  type CartSample = AutoMovieArchetypeRide.ISample<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >;
  function refuse(axis: string, value: unknown, reason: string): never {
    throw createArchetypeError({
      kind: "parameter",
      archetype: horse.archetype,
      axis,
      value,
      feasible: null,
      reason,
      fix: "Put a harnessed horse to a cart built for it, with positive stage durations.",
    });
  }
  for (const key of [
    "approach",
    "connect",
    "release",
    "cruise",
    "acceleration",
    "deceleration",
  ] as const)
    if (params[key] <= 0) refuse(key, params[key], "must be positive");
  if (params.pull.length === 0 || params.depart.length === 0)
    refuse(
      "pull",
      params.pull.length,
      "the pull and the walk out need a leg each",
    );
  if (
    !horse.affordances.some(
      (a: IAutoMovieAffordance): boolean => a.id === "hitch",
    )
  )
    refuse("tack", horse.name, "the horse wears no driving harness hitch");
  fit();
  if (
    params.footing === undefined &&
    [...params.pull, ...params.depart].some(
      (leg: AutoMovieArchetypeQuadruped.IRideLeg): boolean =>
        (leg.rise ?? 0) !== 0,
    )
  )
    refuse(
      "footing",
      params.pull,
      "a graded leg needs authored footing under the cart's wheels",
    );

  // One trajectory: back in, pull and stop, walk out.
  const last: number = params.pull.length;
  const legs: AutoMovieArchetypeQuadruped.IRideLeg[] = [
    {
      kind: "straight",
      length: params.approach,
      reverse: true,
      pause: params.connect,
      equineFootwork: { kind: "rein-back" },
      gait: "walk",
    },
    ...params.pull.map(
      (
        leg: AutoMovieArchetypeQuadruped.IRideLeg,
        k: number,
      ): AutoMovieArchetypeQuadruped.IRideLeg =>
        k === last - 1 ? { ...leg, pause: params.release } : leg,
    ),
    ...params.depart,
  ];
  const ride: AutoMovieArchetypeRide.IRide<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  > = readArchetypeOperation(AutoMovieArchetypeQuadruped.ride(horse, {
    start: params.start,
    legs,
    cruise: params.cruise,
    acceleration: params.acceleration,
    deceleration: params.deceleration,
    speeds: legs.map(
      (_: AutoMovieArchetypeQuadruped.IRideLeg, k: number): number =>
        k === 0 || k === last || k === legs.length - 1 ? 0 : params.cruise,
    ),
    footing: params.footing,
  }));
  function instant(label: string): number {
    return (
      ride.instants.find(
        (candidate: AutoMovieArchetypeEquineDraftPlan.IInstant): boolean =>
          candidate.label === label,
      )?.time ??
      refuse("trajectory", label, `the trajectory has no ${label} instant`)
    );
  }
  const events: AutoMovieArchetypeEquineDraftPlan.IEvents = {
    connect: instant("stop1"),
    pull: instant("depart1"),
    brake:
      instant(`stop${last + 1}`) -
      ride.plan.legSpans[last]!.fastest / params.deceleration,
    release: instant(`stop${last + 1}`),
    depart: instant(`depart${last + 1}`),
  };
  if (events.brake <= events.pull)
    refuse(
      "pull",
      params.pull,
      "the pull is too short to brake from its speed",
    );

  // The cart is drawn only while the horse stands in the shafts: its towing clock starts at the connection and holds outside it.
  const coupled: number = events.depart - events.connect;
  function hold(seconds: number): number {
    return Math.min(coupled, Math.max(0, seconds));
  }
  const leader: AutoMovieArchetypeRide.IRide<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension
  > = {
    plan: ride.plan,
    duration: coupled,
    instants: [],
    at: (seconds: number): HorseSample =>
      ride.at(events.connect + hold(seconds)),
    ...(ride.read === undefined
      ? {}
      : { read: (seconds: number) => ride.read!(events.connect + hold(seconds)) }),
    frame: (
      id: AutoMovieArchetypeEquine.Affordance,
      seconds: number,
    ): IAutoMovieTransform => ride.frame(id, events.connect + hold(seconds)),
  };
  const lines = AutoMovieArchetypeCart.lines(cart);
  if (!lines.success) return lines;
  const terrain = AutoMovieArchetypeQuadrupedFooting.prepare(
      horse.archetype,
      params.footing,
      false,
    );
  if (!terrain.success) return terrain;
  const footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined = terrain.value;
  const ground: ArchetypeTowingGround =
    footing === undefined
      ? (): IArchetypeTowingPlane => ({
          point: { x: 0, y: 0, z: 0 },
          normal: { x: 0, y: 1, z: 0 },
        })
      : (x: number, z: number): AutoMovieArchetype.IAdmission<IArchetypeTowingPlane> => {
          const landing = footing.landing(
              { x, y: 0, z },
              AutoMovieEngineQuaternion.identity(),
            );
          if (!landing.success) return landing;
          const { point, normal } = landing.value;
          return { ...landing, value: { point, normal } };
        };
  const towing = AutoMovieArchetypeCart.towing(cart);
  if (!towing.success) return towing;
  const tow = AutoMovieArchetypeRide.towed(
    leader,
    "hitch",
    cart,
    "coupling",
    {
      type: "terrain",
      support: requireSingleAxleArchetypeTowing(
        cart,
        "coupling",
        towing.value,
      ),
      lines: lines.value,
      ground,
    },
  );
  const warnings = [...(lines.warnings ?? []), ...(terrain.warnings ?? []), ...(towing.warnings ?? []), ...(tow.warnings ?? [])];
  const errors = tow.success ? [] : tow.errors.map((error) => ({
    ...error,
    location: { ...error.location, filmTime: events.connect + (error.location?.filmTime ?? 0) },
  }));
  const towed = tow.value;
  if (towed === null) return { success: false, value: null, errors, warnings };
  const duration = tow.success ? ride.duration : events.connect + towed.duration;
  // Each trace's fixed length is its taut chord, measured once while the horse
  // pulls; a slack trace keeps that length on its catenary.
  type Lay = (from: IAutoMovieVector3, to: IAutoMovieVector3) => IAutoMovieVector3[];
  const lays = new Map<string, Lay>();
  for (const line of (events.pull <= duration ? towed.readTow(hold(events.pull - events.connect)).trailer
    .lines ?? [] : []))
    if (line.id.startsWith("trace"))
      lays.set(
        line.id,
        prepareSlackEquineHarness(
          AutoMovieEngineVector3.distance(line.points[0]!, line.points.at(-1)!),
          SAG_POINTS,
          AutoMovieEngineFilmTolerance.REFINEMENT,
        ),
      );

  if (tow.success) return { success: true, value: { duration, events, ride, at }, warnings };
  return {
    success: false,
    value: {
      duration,
      events: Object.fromEntries(Object.entries(events).filter(([, time]) => time <= duration)),
      ride,
      at,
    },
    errors,
    warnings,
  };

  /*
   * One displayed second.
   */
  function at(
    requested: number,
  ): AutoMovieArchetypeEquineDraftPlan.ISample<
    AutoMovieArchetypeEquine.Affordance,
    AutoMovieArchetypeEquine.Dimension,
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  > {
    const seconds = Math.min(requested, duration);
    const stage: AutoMovieArchetypeEquineDraftPlan.Stage =
      seconds < events.connect
        ? "approach"
        : seconds < events.pull
          ? "connection"
          : seconds < events.brake
            ? "pull"
            : seconds < events.release
              ? "brake"
              : seconds < events.depart
                ? "release"
                : "depart";
    const tension: AutoMovieArchetypeEquineDraftPlan.Tension =
      stage === "pull"
        ? "taut"
        : stage === "connection" || stage === "brake"
          ? "slack"
          : "detached";
    const towTime: number = hold(seconds - events.connect);
    const sampleAt = towed!.readTow(towTime);
    const sample: CartSample = sampleAt.trailer;
    const laid: readonly AutoMovieArchetypeRide.ILineState[] =
      sample.lines ?? [];
    const standing: boolean =
      seconds >= events.connect && seconds < events.depart;
    return {
      stage,
      tension,
      breeching: stage === "brake",
      horse: seconds === events.connect + towTime ? sampleAt.leader : ride.at(seconds),
      cart: sample.archetype,
      placement: sample.placement,
      traces:
        tension === "detached"
          ? []
          : laid
              .filter((line: AutoMovieArchetypeRide.ILineState): boolean =>
                line.id.startsWith("trace"),
              )
              .map(
                (
                  line: AutoMovieArchetypeRide.ILineState,
                ): AutoMovieArchetypeRide.ILineState =>
                  tension === "taut" ? line : slack(line),
              ),
      lines: standing
        ? laid.filter((line: AutoMovieArchetypeRide.ILineState): boolean =>
            line.id.startsWith("line"),
          )
        : [],
    };
  }

  /*
   * A slack trace hanging on the catenary of its fixed length, straight while
   * its chord reaches that length.
   */
  function slack(
    line: AutoMovieArchetypeRide.ILineState,
  ): AutoMovieArchetypeRide.ILineState {
    const lay: Lay | undefined = lays.get(line.id);
    return lay === undefined
      ? line
      : { ...line, points: lay(line.points[0]!, line.points.at(-1)!) };
  }

  /*
   * Refuse a cart whose coupling and single tree were not built for this
   * horse's hitch and points of draft.
   */
  function fit(): void {
    if (
      cart.archetype !== "cart" ||
      !cart.affordances.some(
        (a: IAutoMovieAffordance): boolean => a.id === "coupling",
      )
    )
      refuse(
        "cart",
        cart.name,
        "the carrier is not a horse-drawn two-wheeled cart",
      );
    const hitch: number = horse.affordance("hitch").frame.translation.y;
    const coupling: number = cart.affordance("coupling").frame.translation.y;
    if (Math.abs(hitch - coupling) > 1e-9 * Math.max(1, Math.abs(hitch)))
      refuse(
        "cart",
        coupling,
        `the cart's coupling stands ${coupling} m high, the horse's hitch ${hitch} m: the cart was built for another horse`,
      );
    // A cart that records no fitted withers height leaves nothing to compare.
    const spread: number | undefined = cart.dimensions.withersHeight;
    if (
      spread !== undefined &&
      Math.abs(spread - horse.dimensions.withersHeight!) >
        1e-9 * Math.max(1, Math.abs(spread))
    )
      refuse(
        "cart",
        spread,
        `the cart's single tree and shafts were fitted to a horse ${spread} m at the withers, not ${horse.dimensions.withersHeight} m`,
      );
  }
}
