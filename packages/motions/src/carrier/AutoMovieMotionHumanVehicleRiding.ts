import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanPhases,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law";

/** Riding and gliding actions on authored carrier and runner motion. */
export namespace AutoMovieMotionHumanVehicleRiding {
  /** Timed travel on two worn skate runners. */
  export interface IRollerSkate extends Omit<
    IAutoMovieMotionHumanBase.IGlideTravel,
    "start" | "end" | "strokes"
  > {
    /** Positive seconds for the left push and return. */
    leftPush: number;

    /** Positive seconds for the right push and return. */
    rightPush: number;

    /** Positive seconds to coast after the two pushes. */
    coast: number;

    /** Knee flexion in degrees, or the glide command's stance when absent. */
    crouch?: number;
  }

  /** The supported feet, live pull, and two hand contacts for a water glide. */
  export interface IWaterGlide {
    /** Positive seconds of glide after the hands reach the control. */
    duration: number;

    /** Positive seconds to reach the boom, bar or handle. */
    approach: number;

    /** The deck or ski sites that bear the two feet. */
    feet: IAutoMovieMotionHumanBase.IFeet;

    /** A distinct material grip site for each hand on the control. */
    grips: IAutoMovieMotionHumanBase.IFeet;

    /**
     * The sail, kite or boat load already borne by the equipment at entry.
     * The deck stance responds to it over the entire glide, including approach.
     */
    pull: IAutoMovieMotionHumanBase.IGlidePull;

    /** Knee flexion in degrees, or the glide command's stance when absent. */
    crouch?: number;
  }

  /** A seated entry on a moving carrier. */
  export interface ISeatRide extends Pick<
    IAutoMovieMotionHumanBase.IRide,
    "site" | "share" | "attitude"
  > {
    /** Positive seconds carried after any grip approach. */
    duration: number;
  }

  /** A seated unicyclist carried by a saddle and two moving pedal sites. */
  export interface IUnicycle extends ISeatRide {
    /** The pedal sites, following the authored crank on its wheel. */
    pedals: IAutoMovieMotionHumanBase.IFeet;
  }

  /** A one-handed ride on a mechanical bull. */
  export interface IMechanicalBull extends ISeatRide {
    /** Positive seconds to reach the handle. */
    approach: number;

    /** The bull's handle. */
    handle: IAutoMovieMotionFrameTargetSite;

    /** The hand on the handle. The other remains free. */
    hand: AutoMovieHumanSide;
  }

  /** A seated rider with feet on rests and both hands on the bars. */
  export interface IHandlebarRide extends Omit<
    ISeatRide,
    "share" | "attitude"
  > {
    /** Positive seconds to reach the bar grips. */
    approach: number;

    /** The two peg sites fixed to the motorcycle seat's prop, or live scooter rests. */
    feet: IAutoMovieMotionHumanBase.IFeet;

    /** The separate live left and right bar grips. */
    grips: IAutoMovieMotionHumanBase.IFeet;
  }

  /**
   * Push left, push right, then coast or brake on two worn roller skates.
   *
   * Enter standing on both runners. Supply their worn sites, a route in
   * world metres and a speed cap. The base follows the route and banks
   * into bends using the shared glide command.
   *
   * @throws {AutoMovieMotionHumanRefusal} For an unsupported entry, invalid
   *   route or speed cap, missing runner sites, or infeasible stance.
   * @mechanics delegated
   */
  export function rollerSkate(
    context: IAutoMovieMotionHumanActionContext<IRollerSkate>,
  ): IAutoMovieMotionHumanPrepared {
    const { leftPush, rightPush, coast, crouch, ...route }: IRollerSkate = context.params;
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "leftPush",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "leftPush",
            leftPush,
            0,
            "s",
          ),
          fixed: true,
        },
        {
          name: "rightPush",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "rightPush",
            rightPush,
            0,
            "s",
          ),
          fixed: true,
        },
        {
          name: "coast",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "coast",
            coast,
            0,
            "s",
          ),
          fixed: true,
        },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.glide(context, {
        phases,
        on: {
          type: "runner",
          ...route,
          start: "start",
          end: "end",
          strokes: [
            { side: "left", start: "leftPush", end: "rightPush" },
            { side: "right", start: "rightPush", end: "coast" },
          ],
        },
        ...(crouch === undefined ? {} : { crouch }),
      }),
      parts: [],
      decisive: "leftPush",
    });
  }

  /**
   * Carry a seated unicyclist on its saddle, with both balls of the feet on
   * the live pedals. The cycle and its balance come from the authored carrier.
   *
   * @throws {AutoMovieMotionHumanRefusal} For a nonseated entry, nonpositive
   *   duration or pedal out of reach.
   * @mechanics delegated
   */
  export function unicycle(
    context: IAutoMovieMotionHumanActionContext<IUnicycle>,
  ): IAutoMovieMotionHumanPrepared {
    const { duration, pedals, ...seat }: IUnicycle = context.params;
    AutoMovieMotionHumanEntry.base(context, ["seated"]);
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "pedal",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "duration",
            duration,
            0,
            "s",
          ),
          fixed: true,
        },
      ],
    });
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.ride(context, {
        ...seat,
        phases,
        posture: "seat",
      });
    const riding: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [base]);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: plants(riding, phases, pedals, "ball"),
      decisive: "pedal",
    });
  }

  /**
   * Follow a sailboard's deck sites while taking the boom in both hands.
   * The deck stance responds to the sail's supplied pull.
   *
   * @throws {AutoMovieMotionHumanRefusal} For an unsupported stance, an
   *   occupied hand, nonpositive timing, invalid pull, or unreachable boom.
   * @mechanics delegated
   */
  export function windsurf(
    context: IAutoMovieMotionHumanActionContext<IWaterGlide>,
  ): IAutoMovieMotionHumanPrepared {
    return waterGlide(context, "boomHeld");
  }

  /**
   * Follow a kiteboard's deck sites while taking the kite bar in both hands.
   * The deck stance responds to the kite's supplied pull.
   *
   * @throws {AutoMovieMotionHumanRefusal} For an unsupported stance, an
   *   occupied hand, nonpositive timing, invalid pull, or unreachable bar.
   * @mechanics delegated
   */
  export function kitesurf(
    context: IAutoMovieMotionHumanActionContext<IWaterGlide>,
  ): IAutoMovieMotionHumanPrepared {
    return waterGlide(context, "barHeld");
  }

  /**
   * Follow two ski sites while taking the tow handle in both hands. The
   * deck stance responds to the boat's supplied pull.
   *
   * @throws {AutoMovieMotionHumanRefusal} For an unsupported stance, an
   *   occupied hand, nonpositive timing, invalid pull, or unreachable handle.
   * @mechanics delegated
   */
  export function waterSki(
    context: IAutoMovieMotionHumanActionContext<IWaterGlide>,
  ): IAutoMovieMotionHumanPrepared {
    return waterGlide(context, "towHeld");
  }

  /**
   * Ride a moving elephant astride, with the seat and both thighs carried at
   * the declared site. Enter in the supported pose that will ride the animal.
   *
   * @throws {AutoMovieMotionHumanRefusal} For a nonseated entry or nonpositive duration.
   * @mechanics delegated
   */
  export function rideElephant(
    context: IAutoMovieMotionHumanActionContext<ISeatRide>,
  ): IAutoMovieMotionHumanPrepared {
    const { duration, ...seat }: ISeatRide = context.params;
    AutoMovieMotionHumanEntry.base(context, ["seated"]);
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        {
          name: "riding",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "duration",
            duration,
            0,
            "s",
          ),
          fixed: true,
        },
      ],
    });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanBase.ride(context, {
        ...seat,
        phases,
        posture: "astride",
      }),
      parts: [],
      decisive: "riding",
    });
  }

  /**
   * Ride a mechanical bull astride with a single hand on the live handle.
   * The entry pose rides the translated and tilted saddle. The optional
   * attitude share controls how much the rider counter-tilts.
   *
   * @throws {AutoMovieMotionHumanRefusal} For a nonseated entry, occupied
   *   gripping hand, nonpositive timing, or unreachable handle.
   * @mechanics delegated
   */
  export function rideMechanicalBull(
    context: IAutoMovieMotionHumanActionContext<IMechanicalBull>,
  ): IAutoMovieMotionHumanPrepared {
    const { duration, approach, handle, hand, ...seat }: IMechanicalBull = context.params;
    AutoMovieMotionHumanEntry.base(context, ["seated"]);
    AutoMovieMotionHumanEntry.free(context, { side: hand, axis: "hand" });
    const phases = approachClock(context, approach, duration, "handleHeld");
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.ride(context, {
        ...seat,
        phases,
        posture: "astride",
      });
    const riding: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [base]);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [
        AutoMovieMotionHumanGrip.on(riding, {
          phases,
          target: handle,
          side: hand,
          time: "handleHeld",
          take: false,
          beneath: base,
        }),
      ],
      decisive: "handleHeld",
    });
  }

  /**
   * Carry the astride entry with soles already on the seat's rigid pegs.
   * Reach its moving bar grips. The carrier includes cornering lean, as in Jolt's
   * MotorcycleController (MIT, 7f019b736a52c6ab2585583d588308cd50615292).
   *
   * @throws {AutoMovieMotionHumanRefusal} For a nonseated entry, occupied
   *   hand, nonpositive timing, a peg outside the entered sole or its
   *   carrier, or an unreachable grip.
   * @mechanics delegated
   */
  export function rideMotorcycle(
    context: IAutoMovieMotionHumanActionContext<IHandlebarRide>,
  ): IAutoMovieMotionHumanPrepared {
    return handlebarRide(context, "astride");
  }

  /**
   * Ride a seated scooter with both soles on its floorboard and the hands on
   * its moving bar grips. The rider follows the scooter's authored lean.
   *
   * @throws {AutoMovieMotionHumanRefusal} For a nonseated entry, occupied
   *   hand, nonpositive timing, or unreachable floorboard site or grip.
   * @mechanics delegated
   */
  export function rideScooter(
    context: IAutoMovieMotionHumanActionContext<IHandlebarRide>,
  ): IAutoMovieMotionHumanPrepared {
    return handlebarRide(context, "seat");
  }

  /** Place the approach and retained contact on the action clock. */
  function approachClock<Cue extends string>(
    context: IAutoMovieMotionHumanActionContext,
    approach: number,
    duration: number,
    cue: Cue,
  ): IAutoMovieMotionHumanPhases<"start" | "end" | "approach" | Cue> {
    return AutoMovieMotionHumanPhases.sequence<"approach" | Cue>(context, {
      phases: [
        {
          name: "approach",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "approach",
            approach,
            0,
            "s",
          ),
          fixed: true,
        },
        {
          name: cue,
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "duration",
            duration,
            0,
            "s",
          ),
          fixed: true,
        },
      ],
    });
  }

  /** Fit both feet to their own live material sites for the full action. */
  function plants<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<Instant | "start" | "end">,
    feet: IAutoMovieMotionHumanBase.IFeet,
    point: "sole" | "ball",
  ): readonly IAutoMovieMotionHumanPreparedPart[] {
    return [
      AutoMovieMotionHumanFoot.plant(context, {
        phases,
        side: "left",
        target: feet.left,
        point,
        start: "start",
        end: "end",
        track: "live",
      }),
      AutoMovieMotionHumanFoot.plant(context, {
        phases,
        side: "right",
        target: feet.right,
        point,
        start: "start",
        end: "end",
        track: "live",
      }),
    ];
  }

  /** Take two distinct sites with no custody of the steering or tow prop. */
  function gripPair<Instant extends string>(
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<Instant>,
    grips: IAutoMovieMotionHumanBase.IFeet,
    time: Instant,
    beneath: IAutoMovieMotionHumanPreparedPart,
  ): readonly IAutoMovieMotionHumanPreparedPart[] {
    return [
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target: grips.left,
        side: "left",
        time,
        take: false,
        beneath,
      }),
      AutoMovieMotionHumanGrip.on(context, {
        phases,
        target: grips.right,
        side: "right",
        time,
        take: false,
        beneath,
      }),
    ];
  }

  /** Use the same deck law for the three supplied sources of pull. */
  function waterGlide(
    context: IAutoMovieMotionHumanActionContext<IWaterGlide>,
    cue: "boomHeld" | "barHeld" | "towHeld",
  ): IAutoMovieMotionHumanPrepared {
    const { approach, duration, feet, grips, pull, crouch }: IWaterGlide = context.params;
    AutoMovieMotionHumanEntry.free(context, {
      side: "left",
      axis: "grips.left",
    });
    AutoMovieMotionHumanEntry.free(context, {
      side: "right",
      axis: "grips.right",
    });
    const phases = approachClock(context, approach, duration, cue);
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.glide(context, {
        phases,
        on: { type: "deck", feet, pull },
        ...(crouch === undefined ? {} : { crouch }),
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: gripPair(
        AutoMovieMotionHumanAuthoring.over(context, [base]),
        phases,
        grips,
        cue,
        base,
      ),
      decisive: cue,
    });
  }

  /** Compose the vehicle's bank, two footrests and two handgrips. */
  function handlebarRide(
    context: IAutoMovieMotionHumanActionContext<IHandlebarRide>,
    posture: "astride" | "seat",
  ): IAutoMovieMotionHumanPrepared {
    const { approach, duration, site, feet, grips }: IHandlebarRide = context.params;
    AutoMovieMotionHumanEntry.base(context, ["seated"]);
    AutoMovieMotionHumanEntry.free(context, {
      side: "left",
      axis: "grips.left",
    });
    AutoMovieMotionHumanEntry.free(context, {
      side: "right",
      axis: "grips.right",
    });
    const phases = approachClock(context, approach, duration, "barsHeld");
    const base: IAutoMovieMotionHumanPreparedPart =
      AutoMovieMotionHumanBase.ride(context, {
        phases,
        site,
        posture,
        share: 0,
        ...(posture === "astride" ? { feet } : {}),
      });
    const riding: IAutoMovieMotionHumanActionContext =
      AutoMovieMotionHumanAuthoring.over(context, [base]);
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base,
      parts: [
        ...(posture === "seat" ? plants(riding, phases, feet, "sole") : []),
        ...gripPair(riding, phases, grips, "barsHeld", base),
      ],
      decisive: "barsHeld",
    });
  }
}
