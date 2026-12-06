import type {
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieSamplePhysicalTarget,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "./AutoMovieEngineXpbdBody";
import { preparePhysicalRootServo } from "../internal/physical-root-servo/preparePhysicalRootServo";

/** The servo {@link physicalRootServo} sets. */
export namespace AutoMovieEnginePhysicalRootServo {
  /**
   * Prepare the trunk's orientation servo: held attitude and step moment.
   *
   * Under internal actuation the intended attitude turns with the stance
   * feet's latched heading and the error saturates at `TORSO_ERROR`; under an
   * external wrench it tracks the authored attitude. The servo spans the
   * root's three axes, damped against the authored spin and scaled by the
   * strength; none without root torque, a dynamic root or strength.
   *
   * @param prepared The simulated body, its root's native body and the
   *   integration duration, seconds.
   * @returns From the root's ownership, intent, strength, actuation, the
   *   feet's seating and poses and the lifted limbs, the intended attitude
   *   and the servo's moment, world N m.
   * @returns From whether the root is dynamically owned, its authored intent,
   *   the tracking strength, whether actuation is internal, the feet's seating
   *   and planted poses and the lifted limbs, the intended attitude and the
   *   servo's moment, world N m.
   */
  export function prepareCompute(
    prepared: IPrepareInput,
  ): (input: IInput) => AutoMovieEnginePhysicalRootServo.IResult {
    return preparePhysicalRootServo(prepared);
  }

  /** What every control step of a body shares. */
  export interface IPrepareInput {
    /** Admitted body and physical controller settings. */
    body: IAutoMoviePhysicalSimulationInput.IBody;
    /** Native body at the root. */
    base: AutoMovieEngineXpbdBody;
    /** The integration duration, seconds. */
    dt: number;
  }

  /** Inputs for one control step. */
  export interface IInput {
    /** Whether the root is currently dynamic. */
    rootDynamic: boolean;
    /** Sampled authored root target. */
    rootIntent: IAutoMovieSamplePhysicalTarget.IResult;
    /** Current controller strength. */
    strength: number;
    /** Whether the internal stance servo owns the command. */
    internal: boolean;
    /** Seating anchors by endpoint bone. */
    seating?: Readonly<Record<string, IInputSeatingEntry>>;
    /** Planted foot frames by endpoint bone. */
    planted?: Readonly<Record<string, IAutoMovieRigidTransform>>;
    /** Endpoint bones currently in swing. */
    swinging: readonly string[];
  }

  /** The servo's attitude and moment. */
  export interface IResult {
    /** The attitude the trunk is held at, world. */
    intended: IAutoMovieQuaternion;
    /** The servo's moment, world N m; zero without a servo. */
    orientation: IAutoMovieVector3;
  }

  /** The `anchor` of `seating` of `IInput`. */
  export interface IInputSeatingEntryAnchor {
    /** The foot's world rotation, latched at stance start or last touchdown. */
    rotation: IAutoMovieQuaternion;
  }

  /** The `seating` of `IInput`. */
  export interface IInputSeatingEntry {
    /** The foot's latched support anchor; absent before it is latched. */
    anchor?: IInputSeatingEntryAnchor;
  }
}
