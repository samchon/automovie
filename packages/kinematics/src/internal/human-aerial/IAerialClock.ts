import type {
  IAutoMovieQuaternion as Rotation,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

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
  readonly pushSeconds?: number;
  /** Seconds of horizontal drive after the standing countermovement. */
  readonly driveSeconds?: number;
  /** Ground slide following a posed body touchdown. */
  readonly slide?: {
    readonly part: string;
    readonly friction: number;
    readonly stopSeconds: number;
    readonly direction: Vector;
    readonly speed: number;
    readonly touchdownRoot: Vector;
    readonly arrivalRotation: Rotation;
    readonly groundY: number;
  };
  readonly drag?: {
    readonly terminal: number;
    readonly coefficient: number;
    readonly rise: number;
    readonly ascent: number;
  };
}
