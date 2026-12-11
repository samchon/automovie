import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPlatformDive,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSalto,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFlight } from "../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { aerialCanopyDescent } from "../internal/aerial/aerialCanopyDescent";
import { aerialPlatformDive } from "../internal/aerial/aerialPlatformDive";

/** Airborne action templates that use the performer's current exit frame. */
export namespace AutoMovieMotionHumanAerial {
  /** The named posture keys used during a canopy descent. */
  export type CanopyInstant = "start" | "deploy" | "full" | "end";

  /** A free-fall and canopy descent from an airborne entry. */
  export interface ICanopyDescent
    extends IAutoMovieMotionHumanFlight.IMeasureFall {
    /** The height trigger, inflation time and inflated drag area. */
    canopy: IAutoMovieMotionHumanFlight.ICanopy;

    /** Optional joint and attitude keys from exit to touchdown. */
    keys?: IAutoMovieMotionHumanFlight.IFall<CanopyInstant>["keys"];
  }

  /** A two-foot jump from standing, straight up or to a spot. */
  export interface IJump {
    /**
     * The root's rise above its take-off height, metres; positive.
     * @exclusiveMinimum 0
     */
    apex: number;

    /**
     * The spot on the landing surface the jump comes down on, read at the
     * start. The root lands over it as it stood over the floor beneath it,
     * and as high above it. Straight up when absent.
     */
    to?: IAutoMovieMotionFrameTarget;

    /**
     * Seconds of the crouch and push before the feet leave; positive.
     * @exclusiveMinimum 0
     */
    push: number;

    /**
     * Knee flexion at the deepest of the crouch, degrees in [0, 130]; 70 when absent.
     * @minimum 0
     * @maximum 130
     */
    depth?: number;

    /** Whether the arms swing up with the push; they do when absent. */
    arms?: boolean;
  }

  /**
   * A somersaulting or twisting jump from standing, in place or to a spot
   * (`IAutoMovieMotionHumanSalto.IParams`).
   */
  export type ISalto = IAutoMovieMotionHumanSalto.IParams;

  /** A landing from an airborne entry. */
  export interface ILand {
    /** The feet that touch; both together when absent. */
    feet?: "both" | AutoMovieHumanSide;

    /**
     * Seconds from touchdown until standing again; positive.
     * @exclusiveMinimum 0
     */
    recover: number;

    /**
     * Knee flexion at the deepest, degrees in [0, 130]; by the speed when absent.
     * @minimum 0
     * @maximum 130
     */
    depth?: number;
  }

  /**
   * Stage free-fall, canopy inflation and descent to the touchdown instant.
   *
   * Begin airborne at the exit. Opening, full inflation and touchdown keep
   * the Flight command's measured clock. The approach has no support plants.
   * Touchdown is the decisive cue. The following action supplies any ground
   * contact or landing recovery.
   *
   * @param context The airborne performer, canopy and optional posture keys.
   * @returns The prepared descent through the touchdown cue.
   * @throws {Error} On a supported entry or when Flight
   *   refuses the supplied drag, opening height, landing frame or keys.
   * @see AutoMovieMotionHumanFlight.prepareFall
   * @mechanics delegated
   */
  export function canopyDescent(
    context: IAutoMovieMotionHumanActionContext<ICanopyDescent>,
  ): ReturnType<typeof aerialCanopyDescent> {
    return aerialCanopyDescent(context);
  }

  /**
   * Crouch, push off both feet and fly straight up or to a spot, ending in the
   * air.
   *
   * The crouch and push take `push` seconds, scaled by the manner's tempo.
   * The feet leave at the decisive `takeoff`, the `flight` instant, with the
   * vertical speed `sqrt(2 g apex)`. Straight up, the root rides the
   * ballistic arc back to its take-off height in `sqrt(8 apex / g)` seconds,
   * which gravity fixes. With `to`, the flight carries the floor beneath the
   * entry root to that spot: the root travels the same distance at its own
   * height, and lands higher or lower by the spot's height above the floor,
   * gravity fixing the seconds from the apex and that rise. The action ends
   * airborne at that instant, also named `touchdown`. Play {@link land} next
   * to absorb the landing.
   *
   * @param context The standing performer, the apex, the push and the spot.
   * @returns The prepared jump ending airborne, or the timing, apex or
   *   support findings with any usable motion.
   * @mechanics delegated
   */
  export function jump(
    context: IAutoMovieMotionHumanActionContext<IJump>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    const solved = solve(context);
    if (!solved.success) return solved;
    const flight = solved.value;
    const clock: ReturnType<typeof sequence> = sequence(context, flight.duration);
    if (!clock.success) return clock;
    const phases: IAutoMovieMotionHumanPhases<Instant> = clock.value;
    const propelled = AutoMovieMotionHumanFlight.velocityFromPush(flight, phases.time("flight"));
    if (!propelled.success) return propelled;
    const velocity = propelled.value;
    const launched = push(
      context,
      phases,
      velocity,
    );
    if (!launched.success) return launched;
    const takeoff = launched.value;
    const moved = AutoMovieMotionHumanFlight.arc(
      AutoMovieMotionHumanAuthoring.over(context, [takeoff]),
      { phases, start: "flight", end: "end", velocity },
    );
    return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases: moved.success ? phases : { ...phases, events: () => [] },
      base: launched,
      parts: [moved],
      ...(moved.success ? { decisive: "takeoff" } : {}),
    });
  }

  /**
   * Crouch, push off both feet and somersault or twist, in place or to a spot,
   * ending in the air.
   *
   * The push and the take-off velocity are {@link jump}'s: the vertical speed
   * `sqrt(2 g apex)` and, with `to`, the level speed that carries the floor
   * beneath the entry root to that spot. The flight's seconds come from
   * `AutoMovieMotionHumanFlight.measureRotate` for that velocity, read from
   * the push's displayed release and landing on `to` (or the take-off
   * level), and `AutoMovieMotionHumanFlight.rotate`
   * turns the body through `somersaults` and `twists`, closing into `shape`
   * and opening for the landing (`closed`, `apex`, `opened`). The action ends
   * airborne, also named `touchdown`; play {@link land} next. A standing back
   * tuck is `somersaults: -1, shape: "tuck"`; a side salto is `axis:
   * "sagittal"`; a tour en l'air is `somersaults: 0, twists: 2`.
   *
   * @param context The standing performer, the turns, shape, apex, push and
   *   spot.
   * @returns The prepared salto, decisive as the feet leave, or its findings
   *   with any usable take-off or flight.
   * @mechanics delegated
   */
  export function salto(
    context: IAutoMovieMotionHumanActionContext<ISalto>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    const p: ISalto = context.params;
    const solved = solve(context);
    if (!solved.success) return solved;
    const flight = solved.value;
    // The push's clock does not depend on the flight's length, so the push
    // planned on the ballistic flight leaves at the same second as on the
    // measured one, and the flight is measured from its displayed release.
    const launchClock: ReturnType<typeof sequence> = sequence(context, flight.duration);
    if (!launchClock.success) return launchClock;
    const launch: IAutoMovieMotionHumanPhases<Instant> = launchClock.value;
    const propelled = AutoMovieMotionHumanFlight.velocityFromPush(flight, launch.time("flight"));
    if (!propelled.success) return propelled;
    const velocity = propelled.value;
    const launched = push(
      context,
      launch,
      velocity,
    );
    if (!launched.success) return launched;
    const takeoff = launched.value;
    const over: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [takeoff]);
    const turn: Omit<IAutoMovieMotionHumanFlight.IMeasureRotate, "release"> = {
      somersaults: p.somersaults,
      ...(p.twists === undefined ? {} : { twists: p.twists }),
      ...(p.axis === undefined ? {} : { axis: p.axis }),
      shape: p.shape,
      velocity,
      ...(p.to === undefined ? {} : { land: p.to }),
    };
    const measured = AutoMovieMotionHumanFlight.measureRotate(over, {
        ...turn,
        release: launch.time("flight"),
    });
    if (!measured.success)
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases: { ...launch, events: () => [] },
        base: launched,
        parts: [{ ...measured, value: null }],
      });
    const clock: ReturnType<typeof sequence> = sequence(context, measured.value.duration);
    if (!clock.success)
      return AutoMovieMotionHumanAuthoring.prepareResult(context, {
        phases: { ...launch, events: () => [] },
        base: launched,
        parts: [clock],
      });
    const phases: IAutoMovieMotionHumanPhases<Instant> = clock.value;
    const turning = AutoMovieMotionHumanFlight.rotate(over, {
      ...turn,
      phases,
      start: "flight",
      end: "end",
    });
    return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases: turning.success ? phases : { ...phases, events: () => [] },
      base: launched,
      parts: [turning],
      ...(turning.success ? { decisive: "takeoff" } : {}),
    });
  }

  /**
   * Push off a platform and dive hands first into the water, braking to a
   * stop under the surface (`IAutoMovieMotionHumanPlatformDive`).
   *
   * The push is {@link jump}'s, toward the spot `to` over the water through
   * `apex`. `AutoMovieMotionHumanFlight.prepareDive` measures the leading
   * wrist's crossing from the displayed release; the body closes into the
   * entry `shape` on the ballistic hip path by `lined`, `lineup` seconds
   * before the crossing, holds it through `waterEntry` and stops `stop`
   * seconds later with the wrists, head, hips and ankles under the surface.
   * A platform dive's forward somersault is the half turn the line-up makes
   * from the upright release to the head-down shape.
   *
   * @param context The diver standing on the platform prop, and the dive.
   * @returns The prepared dive, decisive at the water entry, ending immersed.
   * @throws {Error} `parameter` on `lineup` not shorter
   *   than the flight after release or on `stop` not positive; as
   *   `AutoMovieMotionHumanFlight.solve` and `takeoff` for the push; as
   *   `AutoMovieMotionHumanFlight.prepareDive` for an infeasible entry, a wet
   *   line-up or a shallow stop.
   * @mechanics delegated
   */
  export function dive(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanPlatformDive.IParams>,
  ): ReturnType<typeof aerialPlatformDive> {
    return aerialPlatformDive(context);
  }

  /**
   * Absorb a landing from the air and rise to stand.
   *
   * Enter airborne, as {@link jump} and {@link salto} end, with the soles, or
   * the balls with the heels raised, at the floor. The feet touch at the
   * decisive `touchdown`, any raised heel lowers onto the floor, the knees take the
   * incoming speed and the body rises to stand by `stood`, `recover` seconds
   * later (scaled by the manner's tempo). The feet stay planted.
   *
   * @param context The airborne performer, the landing feet and recovery.
   * @returns The prepared landing ending standing, or findings about its
   *   incoming velocity, touchdown support or recovery.
   * @mechanics delegated
   */
  export function land(
    context: IAutoMovieMotionHumanActionContext<ILand>,
  ): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, IAutoMovieMotionHumanPrepared | null> {
    const clock: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<"absorb">> =
      AutoMovieMotionHumanPhases.sequenceResult<"absorb">(context, {
      phases: [{ name: "absorb", length: context.params.recover, event: false }],
      });
    if (!clock.success) return clock;
    const phases: IAutoMovieMotionHumanPhases<"start" | "absorb" | "end"> = clock.value;
    const landed = AutoMovieMotionHumanFlight.land(context, {
        phases,
        time: "start",
        end: "end",
        feet: context.params.feet ?? "both",
        ...(context.params.depth === undefined
          ? {}
          : { depth: context.params.depth }),
    });
    return AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base: landed,
      parts: [],
      decisive: "touchdown",
    });
  }

  /** The clock of a jump: the push, then the flight to the take-off height. */
  type Instant = "start" | "push" | "flight" | "end" | "touchdown";

  /**
   * The take-off velocity and flight time for the apex: straight up, or from
   * the floor beneath the entry root to the landing spot, which the root
   * follows at its own height.
   */
  function solve(
    context: IAutoMovieMotionHumanActionContext<IJump>,
  ): ReturnType<typeof AutoMovieMotionHumanFlight.solve> {
    const to: IAutoMovieMotionFrameTarget | undefined = context.params.to;
    return AutoMovieMotionHumanFlight.solve(context, {
      ...(to === undefined
        ? { start: { type: "root" }, end: { type: "root" } }
        : {
            start: { type: "surface", under: context.entry.posture.root },
            end: to,
          }),
      apex: context.params.apex,
    });
  }

  /** The push of `push` seconds, then the fixed flight. */
  function sequence(
    context: IAutoMovieMotionHumanActionContext<IJump>,
    flight: number,
  ): IAutoMovieResult<IAutoMovieMotionHumanPhases<Instant>, IAutoMovieMotionError, null> {
    return AutoMovieMotionHumanPhases.sequenceResult<"push" | "flight", "touchdown">(
      context,
      {
        phases: [
          { name: "push", length: context.params.push, event: false },
          { name: "flight", length: flight, fixed: true },
        ],
        names: { end: "touchdown" },
      },
    );
  }

  /** The two-foot crouch and push that leaves at `flight` with `velocity`. */
  function push(
    context: IAutoMovieMotionHumanActionContext<IJump>,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    velocity: IAutoMovieMotionHumanFlight.ISolved["velocity"],
  ): ReturnType<typeof AutoMovieMotionHumanFlight.takeoff> {
    return AutoMovieMotionHumanFlight.takeoff(context, {
      phases,
      start: "start",
      time: "flight",
      feet: "both",
      velocity,
      ...(context.params.depth === undefined ? {} : { depth: context.params.depth }),
      ...(context.params.arms === undefined ? {} : { arms: context.params.arms }),
    });
  }
}
