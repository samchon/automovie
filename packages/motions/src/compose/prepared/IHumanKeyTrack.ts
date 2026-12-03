import { AutoMovieEngineMotionKeyCurve as Curve } from "@automovie/engine";

interface IScalarKeyTrack {
  readonly type: "scalar";
  readonly keys: readonly Curve.IKey[];
  readonly angle?: boolean;
}

interface IVectorKeyTrack {
  readonly type: "vector";
  readonly keys: readonly Curve.IVectorKey[];
}

interface IRotationKeyTrack {
  readonly type: "rotation";
  readonly keys: readonly Curve.IRotationKey[];
}

/** Authored keys for a human track before its display curve is encoded. */
export type IHumanKeyTrack =
  | IScalarKeyTrack
  | IVectorKeyTrack
  | IRotationKeyTrack;
