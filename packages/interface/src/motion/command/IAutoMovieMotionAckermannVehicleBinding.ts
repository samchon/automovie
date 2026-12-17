import type { IAutoMovieEntity } from "../../entity/IAutoMovieEntity";
import type { IAutoMovieVehicleAckermann } from "../../entity/IAutoMovieVehicleAckermann";

/** One vehicle rig and its Ackermann steering geometry. */
export interface IAutoMovieMotionAckermannVehicleBinding {
  /** The input category. */
  readonly type: "ackermannVehicle";

  /** Name in the binding environment. */
  readonly name: string;

  /** Finite revision. Advance it whenever the rig or steering parameters change. */
  readonly generation: number;

  /** Keep these inputs stable for every reader bound to this generation. */
  readonly value: {
    /** The vehicle with named links. */
    readonly entity: IAutoMovieEntity<string>;

    /** Steering, wheels and suspension on those links. */
    readonly vehicle: IAutoMovieVehicleAckermann<string>;
  };
}
