import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * One key of a leg.
 */
export interface IHumanLegKey {
  /* Whether the foot rests here or passes through. */
  type: "stop" | "pass";

  /* The motion's second. */
  time: number;

  /* The ankle, metres, in the world or in the keys' input. */
  ankle: IAutoMovieVector3;

  /* The foot's rotation. */
  rotation: IAutoMovieQuaternion;
}
