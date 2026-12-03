import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightFallen,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanFlight,
  AutoMovieMotionHumanPhases,
} from "../authoring";
import { AutoMovieMotionHumanRefusal } from "../law";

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
   * @see AutoMovieMotionHumanFlight.fall
   */
  export function canopyDescent(
    context: IAutoMovieMotionHumanActionContext<ICanopyDescent>,
  ): IAutoMovieMotionHumanPrepared {
    AutoMovieMotionHumanEntry.base(context, ["airborne"]);
    const { canopy, keys, ...descent }: ICanopyDescent = context.params;
    const request: IAutoMovieMotionHumanFlight.IMeasureFall = {
      ...descent,
      canopy,
    };
    const measured: IAutoMovieMotionHumanFlightFallen =
      AutoMovieMotionHumanRefusal.unwrap(
        AutoMovieMotionHumanFlight.measureFall(context, request),
      );
    const phases: IAutoMovieMotionHumanPhases<CanopyInstant | "freeFall"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [
          { name: "freeFall", length: measured.open, fixed: true, event: false },
          { name: "deploy", length: canopy.inflation, fixed: true, event: false },
          {
            name: "full",
            length: measured.land - measured.open - canopy.inflation,
            fixed: true,
            event: false,
          },
        ],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: AutoMovieMotionHumanFlight.fall(context, {
        ...request,
        phases,
        start: "start",
        open: "deploy",
        end: "end",
        keys,
      }),
      parts: [],
      decisive: "touchdown",
    });
  }
}
