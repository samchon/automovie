import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFoot,
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanPhases,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law";

/** Seated performances that combine a live primary control and one lever stroke. */
export namespace AutoMovieMotionHumanVehicleCabin {
  /** The seated entry and the action's fixed cues. */
  export interface ICabin {
    /** The moving seat and the rider's optional response to its movement. */
    seat: Pick<IAutoMovieMotionHumanBase.IRide, "site" | "share" | "attitude">;

    /** The left and right foot surfaces, read on the moving cabin. */
    feet: IAutoMovieMotionHumanBase.IFeet;

    /** The hand that stays with the primary control while the other works the lever. */
    primaryHand: AutoMovieHumanSide;

    /** Positive seconds to take the primary control. */
    approach: number;

    /** Positive seconds to scan the target and reach the lever. */
    scan: number;

    /** Positive seconds from contact with the lever to completion of its stroke. */
    stroke: number;

    /** Positive seconds for the operating hand to return to its entry position. */
    recover: number;
  }

  /** A grip that rides an independently articulated cabin lever. */
  export interface ILever {
    /** The grip site on the hinged lever. */
    target: IAutoMovieMotionFrameTargetSite;

    /** The signed change in lever angle, degrees in the hinge's coordinates. */
    angle: number;
  }

  /** A driver checking a mirror and shifting a hinged selector. */
  export interface IDrive extends ICabin {
    /** A rim grip carried by the authored steering wheel motion. */
    wheel: IAutoMovieMotionFrameTargetSite;

    /** The mirror the driver checks before shifting. */
    mirror: IAutoMovieMotionFrameTarget;

    /** The selector grip and its change of gear. */
    selector: ILever;
  }

  /** A pilot scanning an instrument and working a hinged throttle. */
  export interface IPilot extends ICabin {
    /** A grip carried by the authored yoke or stick motion. */
    yoke: IAutoMovieMotionFrameTargetSite;

    /** The instrument the pilot checks before moving the throttle. */
    instrument: IAutoMovieMotionFrameTarget;

    /** The throttle grip and its commanded travel. */
    throttle: ILever;
  }

  /**
   * Follow a moving steering rim with one hand while checking a mirror and shifting.
   *
   * Enter seated with both feet on their named surfaces and hands free. The
   * steering grip closes at `mirrorCheck` and remains through `shiftGear` and
   * `recover`. The other hand reaches during the mirror check, drives the
   * selector through the shift and returns to its entry position.
   *
   * The vehicle supplies its seat, pedals and steering motion, as Godot's
   * VehicleBody3D supplies steering independently of the rider (MIT,
   * 8bcb7986fa6b08727bac7d1db32920af445bf508, scene/3d/physics/vehicle_body_3d.cpp).
   * The selector's drive is published on the action clock.
   *
   * @throws {AutoMovieMotionHumanRefusal} For an incompatible entry, a
   *   nonpositive phase, an unreachable contact or unavailable lever travel.
   * @mechanics delegated
   */
  export function drive(
    context: IAutoMovieMotionHumanActionContext<IDrive>,
  ): IAutoMovieMotionHumanPrepared {
    const { wheel, mirror, selector }: IDrive = context.params;
    return prepare(context, wheel, mirror, selector, {
      scan: "mirrorCheck",
      stroke: "shiftGear",
    });
  }

  /**
   * Follow a moving yoke or stick with one hand while scanning an instrument
   * and moving the throttle with the other.
   *
   * Enter seated with both feet on their named surfaces and hands free. The
   * primary grip closes at `instrumentScan`. The throttle moves from
   * `adjustThrottle` to `recover`; the primary grip stays through recovery.
   * Supply pedal sites on the aircraft's motion for both feet.
   *
   * @throws {AutoMovieMotionHumanRefusal} For an incompatible entry, a
   *   nonpositive phase, an unreachable contact or unavailable lever travel.
   * @mechanics delegated
   */
  export function pilot(
    context: IAutoMovieMotionHumanActionContext<IPilot>,
  ): IAutoMovieMotionHumanPrepared {
    const { yoke, instrument, throttle }: IPilot = context.params;
    return prepare(context, yoke, instrument, throttle, {
      scan: "instrumentScan",
      stroke: "adjustThrottle",
    });
  }

  interface ICues {
    scan: "mirrorCheck" | "instrumentScan";
    stroke: "shiftGear" | "adjustThrottle";
  }

  /** Put the same seated contacts and two-hand division on either cabin clock. */
  function prepare(
    context: IAutoMovieMotionHumanActionContext<ICabin>,
    control: IAutoMovieMotionFrameTargetSite,
    glance: IAutoMovieMotionFrameTarget,
    lever: ILever,
    cues: ICues,
  ): IAutoMovieMotionHumanPrepared {
    const { seat, feet, primaryHand, approach, scan, stroke, recover }: ICabin =
      context.params;
    const operatingHand: AutoMovieHumanSide =
      primaryHand === "left" ? "right" : "left";
    AutoMovieMotionHumanEntry.base(context, ["seated"]);
    AutoMovieMotionHumanEntry.free(context, {
      side: primaryHand,
      axis: "primaryHand",
    });
    AutoMovieMotionHumanEntry.free(context, {
      side: operatingHand,
      axis: "lever",
    });
    const phases = AutoMovieMotionHumanPhases.sequence(context, {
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
          name: cues.scan,
          length: AutoMovieMotionHumanRefusal.Bound.above("scan", scan, 0, "s"),
          fixed: true,
        },
        {
          name: cues.stroke,
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "stroke",
            stroke,
            0,
            "s",
          ),
          fixed: true,
        },
        {
          name: "recover",
          length: AutoMovieMotionHumanRefusal.Bound.above(
            "recover",
            recover,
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
      parts: [
        AutoMovieMotionHumanFoot.plant(riding, {
          phases,
          side: "left",
          target: feet.left,
          start: "start",
          end: "end",
          track: "live",
        }),
        AutoMovieMotionHumanFoot.plant(riding, {
          phases,
          side: "right",
          target: feet.right,
          start: "start",
          end: "end",
          track: "live",
        }),
        AutoMovieMotionHumanGrip.on(riding, {
          phases,
          side: primaryHand,
          target: control,
          time: cues.scan,
          take: false,
          beneath: base,
        }),
        AutoMovieMotionHumanLook.at(riding, {
          phases,
          target: glance,
          start: cues.scan,
          end: cues.stroke,
          recruit: "head",
        }),
        AutoMovieMotionHumanGrip.drive(riding, {
          phases,
          target: lever.target,
          effector: { type: "hand", side: operatingHand, surface: "grip" },
          mechanism: { type: "swing", angle: lever.angle },
          start: cues.scan,
          time: cues.stroke,
          holdEnd: "recover",
          end: "end",
        }),
      ],
      decisive: cues.stroke,
    });
  }
}
