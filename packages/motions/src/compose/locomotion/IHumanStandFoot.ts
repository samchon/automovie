import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * One foot of a quiet stance from its entry: planted, it rolls flat about its
 * bearing socket; otherwise it stands where it is placed throughout.
 */
export type IHumanStandFoot = IHumanStandFootPlanted | IHumanStandFootPlaced;

/*
 * A foot that keeps its entry plant and rolls flat about its bearing socket.
 */
export interface IHumanStandFootPlanted {
  type: "planted";

  /*
   * The bearing socket and its fixed floor point, world metres.
   */
  pivot: IAutoMovieMotionHumanFoot.ISocket;

  /*
   * The heading the sole keeps, degrees.
   */
  heading: number;

  /*
   * The entry's pitch, degrees, settling to 0.
   */
  pitch: number;

  /*
   * The entry's roll, degrees, settling to 0.
   */
  roll: number;

  /*
   * The entry's toe flexion, degrees, settling to 0.
   */
  toes: number;
}

/*
 * A foot the entry left unplanted, set down at its rest place.
 */
export interface IHumanStandFootPlaced {
  type: "placed";

  /*
   * Where it stands, world metres.
   */
  placement: IAutoMovieMotionHumanFoot.IPlacement;

  /*
   * The bearing offset in the foot's frame, metres.
   */
  contact: IAutoMovieVector3;
}
