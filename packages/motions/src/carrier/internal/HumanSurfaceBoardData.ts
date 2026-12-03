import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieVector3,
} from "@automovie/interface";

export namespace HumanSurfaceBoardData {
  export const SKATEBOARD = {
    settle: 0.04,
    step: 0.06,
    push: 0.14,
    recover: 0.24,
    stance: 0.37,
    load: 0.44,
    pop: 0.5,
    tail: 0.54,
    lift: 0.54,
    apex: 0.65,
    land: 0.79,
    absorb: 0.87,
  } as const;

  export const SURFBOARD = {
    mount: 0.18,
    paddleEnd: 0.32,
    palms: 0.38,
    overlap: 0.62,
    release: 0.66,
    flight: 0.71,
    feet: 0.77,
    settle: 0.91,
  } as const;

  /*
   * The axis a handle is wrapped about: its affordance frame's local +X.
   */
  export const HANDLE: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

  /*
   * Seconds over which a riding hand reaches its grip on the support (provisional
   * staging).
   */
  export const REACH: number = 0.4;

  /*
   * Hand subsequent actions a settled stance after the board transfer.
   */
  export const END: IAutoMovieMotionHumanActionLaw["interrupts"] = {
    any: [{ window: { start: 1, end: 1 }, kind: "inertialize", entry: 0 }],
  };
}
