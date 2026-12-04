import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { QuadrupedRidePose } from "../quadruped-placement/QuadrupedRidePose";
import type { QuadrupedStridePlan } from "../quadruped-gait/QuadrupedStridePlan";
import type { EquineFootwork } from "../equine-footing/EquineFootwork";
import type { EquineJump } from "./EquineJump";
import { EquinePitch } from "../equine-body-placement/EquinePitch";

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
        { time: strides.secondsAt(flight.approach), label: "jumpApproach" },
        { time: takeoff, label: "jumpTakeoff" },
        { time: landing, label: "jumpLanding" },
        { time: strides.secondsAt(flight.recovery), label: "jumpRecovery" },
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
   * Prepare a swing carried by the flying body. Keep its exact release and
   * touchdown in their own body frames, and the corresponding floor in world
   * space so the displayed hoof stays above it as the body turns.
   */
  export function prepareSwing(
    aim: (state: AutoMovieArchetypeTrajectory.IState, amount: number) => IAim,
    lifted: AutoMovieArchetypeTrajectory.IState,
    landed: AutoMovieArchetypeTrajectory.IState,
  ): (current: AutoMovieArchetypeTrajectory.IState, along: number) => IAim {
    const opening: IAim = aim(lifted, 0);
    const closing: IAim = aim(landed, 1);
    const from: AutoMovieArchetypeQuadrupedFooting.ISurface = floor(opening);
    const to: AutoMovieArchetypeQuadrupedFooting.ISurface = floor(closing);
    const carriedAt: (along: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(from.point, to.point);
    const groundAt: (along: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(
        AutoMovieEngineVector3.add(
          lifted.placement.translation,
          AutoMovieEngineQuaternion.rotateVector(
            lifted.placement.rotation,
            from.point,
          ),
        ),
        AutoMovieEngineVector3.add(
          landed.placement.translation,
          AutoMovieEngineQuaternion.rotateVector(
            landed.placement.rotation,
            to.point,
          ),
        ),
      );
    const normalAt: (along: number) => IAutoMovieVector3 =
      AutoMovieEngineVector3.prepareLerp(
        AutoMovieEngineQuaternion.rotateVector(
          lifted.placement.rotation,
          from.normal,
        ),
        AutoMovieEngineQuaternion.rotateVector(
          landed.placement.rotation,
          to.normal,
        ),
      );
    const orientationAt: (along: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(
        opening.orientation ?? AutoMovieEngineQuaternion.identity(),
        closing.orientation ?? AutoMovieEngineQuaternion.identity(),
      );
    const lateral: boolean = opening.x !== undefined && closing.x !== undefined;
    return (current: AutoMovieArchetypeTrajectory.IState, along: number): IAim => {
      const carried: IAutoMovieVector3 = carriedAt(along);
      const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        current.placement.rotation,
      );
      const ground: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(
          groundAt(along),
          current.placement.translation,
        ),
      );
      const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineQuaternion.rotateVector(inverse, normalAt(along)),
      );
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
        ...(lateral ? { x: contact.x } : {}),
        z: contact.z,
        orientation: orientationAt(along),
        surface: { point: contact, normal },
      };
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
