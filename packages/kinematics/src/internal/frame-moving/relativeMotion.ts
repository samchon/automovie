import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IMoving } from "./IMoving";
import { relativeTo } from "./relativeTo";

/** Tell how a moving frame moves as seen from another one, in the numbers of the curves of a root. */
export function relativeMotion(from: IMoving, of: IMoving): IRelative {
  const { position, rotation }: IAutoMovieRigidTransform = relativeTo(
    from.at,
    of.at,
  );
  const inward = (one: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(from.at.rotation),
      one,
    );
  const carried: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    AutoMovieGeometryVector3.cross(
      from.velocity.angular,
      AutoMovieGeometryVector3.subtract(of.at.position, from.at.position),
    ),
    AutoMovieGeometryMath.radians(1),
  );
  const shift: IAutoMovieVector3 = inward(
    AutoMovieGeometryVector3.subtract(
      AutoMovieGeometryVector3.subtract(
        of.velocity.linear,
        from.velocity.linear,
      ),
      carried,
    ),
  );
  const half: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    inward(
      AutoMovieGeometryVector3.subtract(
        of.velocity.angular,
        from.velocity.angular,
      ),
    ),
    AutoMovieGeometryMath.radians(1) / 2,
  );
  const turn: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(
    { ...half, w: 0 },
    rotation,
  );
  return {
    place: {
      values: Float64Array.of(position.x, position.y, position.z),
      rates: Float64Array.of(shift.x, shift.y, shift.z),
    },
    attitude: {
      values: Float64Array.of(rotation.x, rotation.y, rotation.z, rotation.w),
      rates: Float64Array.of(turn.x, turn.y, turn.z, turn.w),
    },
  };
}

/** Place and attitude of one frame in another one, with their changes per second. */
interface IRelative {
  readonly place: { readonly values: Float64Array; readonly rates: Float64Array };
  readonly attitude: { readonly values: Float64Array; readonly rates: Float64Array };
}
