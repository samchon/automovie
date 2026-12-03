import {
  type AutoMovieEngineMotionKeyChannels as Channels,
  AutoMovieEngineMotionKeyCurve as Curve,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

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

/** Bind the authored track's value lanes before encoding display coefficients. */
export function prepareHumanKeyReader(
  channel: IHumanKeyTrack,
): (t: number) => readonly number[] {
  if (channel.type === "scalar") {
    const scalar: Curve.IPrepared = requireHumanKeyCurve(
      Curve.prepare(channel.keys, {
        angle: channel.angle === true,
        peak: false,
      }),
    );
    return (t: number): readonly number[] => [scalar.at(t)];
  }
  if (channel.type === "vector") {
    const vector: Curve.IPreparedVector = requireHumanKeyCurve(
      Curve.prepareVector(channel.keys, { peak: false }),
    );
    return (t: number): readonly number[] => {
      const v: IAutoMovieVector3 = vector.at(t);
      return [v.x, v.y, v.z];
    };
  }
  const rotation: Curve.IPreparedRotation = requireHumanKeyCurve(
    Curve.prepareRotation(channel.keys),
  );
  return (t: number): readonly number[] => {
    const q: IAutoMovieQuaternion = rotation.at(t);
    return [q.x, q.y, q.z, q.w];
  };
}

/** Carry an engine admission refusal through the human command's diagnostic boundary. */
export function requireHumanKeyCurve<T>(
  result:
    | IAutoMovieMotionPreparationSuccess<T>
    | IAutoMovieEngineRefusal<Channels.RefusalKind | "channel">,
): T {
  if (result.success) return result.value;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: result.axis,
    value: result.value,
    feasible:
      result.feasible === null
        ? null
        : {
            kind: "range",
            minimum: result.feasible.minimum,
            maximum: result.feasible.maximum,
            unit: result.feasible.unit,
          },
    reason: {
      velocity: "the declared tangent turns the curve back between keys",
      times: "key seconds must be strictly increasing",
      domain: "the numeric domain cannot represent this key curve",
      count: "the entries must align with the key seconds",
      channel: "the read must select an available channel",
    }[result.type],
    fix: result.fix,
  });
}
