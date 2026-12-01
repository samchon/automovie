import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadrupedFooting } from "../AutoMovieArchetypeQuadrupedFooting";
import type { QuadrupedRidePose } from "../quadruped/QuadrupedRidePose";
import type { QuadrupedStridePlan } from "../quadruped/QuadrupedStridePlan";
import type { EquineFootwork } from "./EquineFootwork";
import type { EquineJump } from "./EquineJump";
import { EquinePitch } from "./EquinePitch";

/*
 * A planned jump's events on one assembled ride's film clock, and the swings
 * its flight carries.
 */
export namespace EquineFlightClock {
  /*
   * A planned jump's events on the film clock of one assembled ride: the
   * push-off, final hind liftoff, first fore landing and the end of the landing
   * stance, the published jump cues, and the trunk's pitch through them.
   * Parameter flight: The planned flight, or undefined for a ride without a jump.
   * Parameter strides: The assembled stride plan.
   * Parameter centre: The body's rest centre of mass, model metres, about which the
   * trunk turns in flight.
   * Returns: The flight's seconds, cues and trunk pitch; zeros, no cues and no
   * pitch without a jump.
   */
  export function of(
    flight: EquineJump.IFlight | undefined,
    strides: QuadrupedStridePlan.IPlan,
    centre: IAutoMovieVector3,
  ): IClock {
    if (flight === undefined)
      return { push: 0, takeoff: 0, landing: 0, absorb: 0, instants: [] };
    const push: number = strides.secondsAt(flight.push);
    const takeoff: number = strides.secondsAt(flight.takeoff);
    const landing: number = strides.secondsAt(flight.landing);
    const absorb: number = strides.secondsAt(flight.absorb);
    return {
      push,
      takeoff,
      landing,
      absorb,
      pitch: EquinePitch.plan(
        { y: centre.y, z: centre.z },
        push,
        takeoff,
        landing,
        absorb,
      ),
      instants: [
        { seconds: strides.secondsAt(flight.approach), label: "jumpApproach" },
        { seconds: takeoff, label: "jumpTakeoff" },
        { seconds: landing, label: "jumpLanding" },
        { seconds: strides.secondsAt(flight.recovery), label: "jumpRecovery" },
      ],
    };
  }

  /*
   * Whether the jump's flight carries a swing: one that lifts before the held
   * phase and lands after it.
   * Parameter flight: The planned flight, if any.
   * Parameter liftoff: The swing's liftoff phase.
   * Parameter coming: The swing's landing phase.
   * Returns: True for a swing spanning the hold.
   */
  export function carries(
    flight: EquineJump.IFlight | undefined,
    liftoff: number,
    coming: number,
  ): boolean {
    return (
      flight !== undefined && liftoff <= flight.phase && coming > flight.phase
    );
  }

  /*
   * A hoof's goal at a trajectory state and a swing share, as the hoof track gives
   * it.
   */
  export type IAim = Pick<
    QuadrupedRidePose.IGoal,
    "x" | "z" | "orientation" | "surface"
  >;

  /*
   * The goal of a swing the flying body carries: the hoof leaves with the body,
   * so its goal is its liftoff goal in the body's own frame at liftoff, blended
   * by the swing's progress to its landing goal in the body's frame at landing.
   * The swing travels, rises and turns with the flying body from its own
   * liftoff instead of trailing on the ground the body has left, and the hoof
   * clock's hold keeps it where it is on the trunk. A hoof behind the hips
   * sinks as the trunk turns nose-up about them in the push-off, so the carried
   * hoof is kept on or above the ground, as a swinging hoof rises above a crest
   * (`QuadrupedHoofTrack.target`).
   * Parameter aim: The hoof track's goal at a trajectory state with its displayed
   * placement, at a swing share.
   * Parameter shown: The trajectory state at a second with the body's displayed
   * placement.
   * Parameter current: The current trajectory state with the body's displayed
   * placement.
   * Parameter liftoff: The swing's liftoff second.
   * Parameter landing: The swing's landing second.
   * Parameter along: The swing's progress, zero to one.
   * Returns: The carried goal, its support plane the ground's as the current
   * body sees it.
   */
  export function swing(
    aim: (state: AutoMovieArchetypeTrajectory.IState, amount: number) => IAim,
    shown: (seconds: number) => AutoMovieArchetypeTrajectory.IState,
    current: AutoMovieArchetypeTrajectory.IState,
    liftoff: number,
    landing: number,
    along: number,
  ): IAim {
    const lifted: AutoMovieArchetypeTrajectory.IState = shown(liftoff);
    const landed: AutoMovieArchetypeTrajectory.IState = shown(landing);
    const ends: readonly [IAim, IAim] = [aim(lifted, 0), aim(landed, 1)];
    const from: AutoMovieArchetypeQuadrupedFooting.ISurface = floor(ends[0]);
    const to: AutoMovieArchetypeQuadrupedFooting.ISurface = floor(ends[1]);
    const carried: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      from.point,
      to.point,
      along,
    );

    // The ground the hoof left and the ground it lands on, blended in the world and seen from the current body.
    function world(
      state: AutoMovieArchetypeTrajectory.IState,
      local: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      return AutoMovieEngineQuaternion.rotateVector(
        state.placement.rotation,
        local,
      );
    }
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      current.placement.rotation,
    );
    const ground: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.lerp(
          AutoMovieEngineVector3.add(
            lifted.placement.translation,
            world(lifted, from.point),
          ),
          AutoMovieEngineVector3.add(
            landed.placement.translation,
            world(landed, to.point),
          ),
          along,
        ),
        current.placement.translation,
      ),
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.lerp(
          world(lifted, from.normal),
          world(landed, to.normal),
          along,
        ),
      ),
    );
    // A contact below that ground is raised onto it along its normal.
    const contact: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      carried,
      normal,
      Math.max(
        0,
        AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(ground, carried),
          normal,
        ),
      ),
    );
    return {
      ...(ends[0].x === undefined || ends[1].x === undefined
        ? {}
        : { x: contact.x }),
      z: contact.z,
      orientation: AutoMovieEngineQuaternion.slerp(
        ends[0].orientation ?? AutoMovieEngineQuaternion.identity(),
        ends[1].orientation ?? AutoMovieEngineQuaternion.identity(),
        along,
      ),
      surface: { point: contact, normal },
    };
  }

  /*
   * One assembly's flight events.
   */
  export interface IClock {
    /*
     * Film second both hinds are down for the push-off.
     */
    push: number;
    /*
     * Film second of final hind liftoff.
     */
    takeoff: number;
    /*
     * Film second of first fore landing.
     */
    landing: number;
    /*
     * Film second the first fore stance ends.
     */
    absorb: number;
    /*
     * The published jump cues.
     */
    instants: readonly EquineFootwork.IInstant[];
    /*
     * The trunk's planned height and pitch through the jump; absent without a
     * jump.
     */
    pitch?: EquinePitch.IPlan;
  }

  /*
   * A goal's support plane: its own, else the model floor under it.
   */
  function floor(end: IAim): AutoMovieArchetypeQuadrupedFooting.ISurface {
    return (
      end.surface ?? {
        point: { x: end.x ?? 0, y: 0, z: end.z },
        normal: { x: 0, y: 1, z: 0 },
      }
    );
  }
}
