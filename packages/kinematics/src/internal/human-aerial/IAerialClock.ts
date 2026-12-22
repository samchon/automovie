import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import type { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import type { IAerialRest } from "./IAerialRest";

export interface IAerialClock {
  readonly entry: Frame;
  readonly exit: Frame;
  readonly velocity: Vector;
  // Operation seconds exclude the adjoining push and recovery.
  readonly seconds: number;
  readonly anchors: Readonly<Record<string, number>>;
  readonly origin: Vector;
  readonly launch: Vector;
  readonly gravity: number;
  readonly impact: Vector;
  /** The air that slows the descent; a vacuum when absent. */
  readonly air?: Omit<Air.IAirDescentProps, "velocity">;
  /** Metres per second that the free course never exceeds. */
  readonly fastest: number;
  readonly pushSeconds?: number;
  /** Seconds of horizontal drive after the standing countermovement. */
  readonly driveSeconds?: number;
  /** The declared surface that the flight arrives on, +Y its normal; level ground under the body when absent. */
  readonly land?: Frame;
  /** The ground that a posed body slides over after its touchdown. */
  readonly slide?: { readonly groundY: number };
  /** How the landed or immersed body comes to rest. */
  readonly rest?: IAerialRest;
  /**
   * World angular velocity at release that the support left the body with. The
   * course is then that of an upright body with the same mass centre.
   */
  readonly spin?: Vector;
  /** The turns made on the way, with the pitch of an arrival shape in them. */
  readonly turns?: {
    readonly somersaults: number;
    readonly twists: number;
    readonly axis?: "transverse" | "sagittal";
  };
}
