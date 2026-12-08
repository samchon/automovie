import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFlight } from "../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { aerialCanopyDescent } from "../internal/aerial/aerialCanopyDescent";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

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
    /** The root's rise above its take-off height, metres; positive. */
    apex: number;

    /**
     * The spot on the landing surface the jump comes down on, read at the
     * start. The root lands over it as it stood over the floor beneath it,
     * and as high above it. Straight up when absent.
     */
    to?: IAutoMovieMotionFrameTarget;

    /** Seconds of the crouch and push before the feet leave; positive. */
    push: number;

    /** Knee flexion at the deepest of the crouch, degrees in [0, 130]; 70 when absent. */
    depth?: number;

    /** Whether the arms swing up with the push; they do when absent. */
    arms?: boolean;
  }

  /**
   * A somersaulting jump from standing, such as a standing back tuck, landing
   * where it took off: its turns, not the flight to a spot, time the flight.
   */
  export interface ISalto extends Omit<IJump, "to"> {
    /** Somersault turns; positive tips the head forward, negative back. */
    somersaults: number;

    /** Twist turns; positive turns to the left. None when absent. */
    twists?: number;

    /** The axis somersaulted about; `transverse` when absent. */
    axis?: IAutoMovieMotionHumanFlight.IMeasureRotate["axis"];

    /** The shape held between closing and opening. */
    shape: IAutoMovieMotionHumanFlight.Shape;
  }

  /** A landing from an airborne entry. */
  export interface ILand {
    /** The feet that touch; both together when absent. */
    feet?: "both" | AutoMovieHumanSide;

    /** Seconds from touchdown until standing again; positive. */
    recover: number;

    /** Knee flexion at the deepest, degrees in [0, 130]; by the speed when absent. */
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
   * @throws {AutoMovieMotionHumanRefusal} On a supported entry or when Flight
   *   refuses the supplied drag, opening height, landing frame or keys.
   * @see AutoMovieMotionHumanFlight.prepareFall
   * @mechanics delegated
   */
  export function canopyDescent(
    context: IAutoMovieMotionHumanActionContext<ICanopyDescent>,
  ): IAutoMovieMotionHumanPrepared {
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
   * @returns The prepared jump, ending airborne.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanFlight.solve`
   *   for an apex that is not positive or lower than the spot's rise, and as
   *   `AutoMovieMotionHumanFlight.takeoff` for an unplanted stance or a depth
   *   outside its range.
   * @mechanics delegated
   */
  export function jump(
    context: IAutoMovieMotionHumanActionContext<IJump>,
  ): IAutoMovieMotionHumanPrepared {
    const flight: IAutoMovieMotionHumanFlight.ISolved = solve(context);
    const phases: IAutoMovieMotionHumanPhases<Instant> = sequence(
      context,
      flight.duration,
    );
    const takeoff: IAutoMovieMotionHumanPreparedPart = push(
      context,
      phases,
      flight.velocity,
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: takeoff,
      parts: [
        AutoMovieMotionHumanFlight.arc(
          AutoMovieMotionHumanAuthoring.over(context, [takeoff]),
          { phases, start: "flight", end: "end", velocity: flight.velocity },
        ),
      ],
      decisive: "takeoff",
    });
  }

  /**
   * Crouch, push off both feet and somersault, ending in the air.
   *
   * The push is {@link jump}'s. The flight's seconds come from
   * `AutoMovieMotionHumanFlight.measureRotate` for the take-off speed
   * `sqrt(2 g apex)`, and `AutoMovieMotionHumanFlight.rotate` turns the body
   * through `somersaults` and `twists`, closing into `shape` and opening for
   * the landing (`closed`, `apex`, `opened`). The action ends airborne, also
   * named `touchdown`; play {@link land} next. A standing back tuck is
   * `somersaults: -1, shape: "tuck"`; a side salto is `axis: "sagittal"`.
   *
   * @param context The standing performer, the turns, shape, apex and push.
   * @returns The prepared salto, decisive as the feet leave, ending airborne.
   * @throws {AutoMovieMotionHumanRefusal} As
   *   `AutoMovieMotionHumanFlight.measureRotate` for turns the flight cannot
   *   complete, with the feasible turns; as {@link jump}.
   * @mechanics delegated
   */
  export function salto(
    context: IAutoMovieMotionHumanActionContext<ISalto>,
  ): IAutoMovieMotionHumanPrepared {
    const p: ISalto = context.params;
    const flight: IAutoMovieMotionHumanFlight.ISolved = solve(context);
    const turn: IAutoMovieMotionHumanFlight.IMeasureRotate = {
      somersaults: p.somersaults,
      ...(p.twists === undefined ? {} : { twists: p.twists }),
      ...(p.axis === undefined ? {} : { axis: p.axis }),
      shape: p.shape,
      velocity: flight.velocity,
    };
    const measured = AutoMovieMotionHumanRefusal.unwrap(
      AutoMovieMotionHumanFlight.measureRotate(context, turn),
    );
    const phases: IAutoMovieMotionHumanPhases<Instant> = sequence(
      context,
      measured.duration,
    );
    const takeoff: IAutoMovieMotionHumanPreparedPart = push(
      context,
      phases,
      flight.velocity,
    );
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: takeoff,
      parts: [
        AutoMovieMotionHumanFlight.rotate(
          AutoMovieMotionHumanAuthoring.over(context, [takeoff]),
          { ...turn, phases, start: "flight", end: "end" },
        ),
      ],
      decisive: "takeoff",
    });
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
   * @returns The prepared landing, ending standing.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanFlight.land`:
   *   for an entry with no incoming velocity, a sole off the floor at
   *   touchdown, or a recovery too short for the stance to rise.
   * @mechanics delegated
   */
  export function land(
    context: IAutoMovieMotionHumanActionContext<ILand>,
  ): IAutoMovieMotionHumanPrepared {
    const phases = AutoMovieMotionHumanPhases.sequence<"absorb">(context, {
      phases: [{ name: "absorb", length: context.params.recover, event: false }],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanFlight.land(context, {
        phases,
        time: "start",
        end: "end",
        feet: context.params.feet ?? "both",
        ...(context.params.depth === undefined
          ? {}
          : { depth: context.params.depth }),
      }),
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
  ): IAutoMovieMotionHumanFlight.ISolved {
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
  ): IAutoMovieMotionHumanPhases<Instant> {
    return AutoMovieMotionHumanPhases.sequence<"push" | "flight", "touchdown">(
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
  ): IAutoMovieMotionHumanPreparedPart {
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
