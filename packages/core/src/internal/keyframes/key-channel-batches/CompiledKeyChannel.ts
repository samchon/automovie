import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  AutoMovieCoreMotionKeyCurve as Curve,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyCurve";
import type { ICompiledMotionKeyChannel } from "../key-segments/ICompiledMotionKeyChannel";

/** A compiled scalar, vector or rotation channel of a shared clock. */
export type CompiledKeyChannel =
  | ICompiledMotionKeyChannel<number, number, Curve.IPrepared>
  | ICompiledMotionKeyChannel<
      IAutoMovieVector3,
      IAutoMovieVector3,
      Curve.IPreparedVector
    >
  | ICompiledMotionKeyChannel<
      IAutoMovieQuaternion,
      IAutoMovieVector3 | undefined,
      Curve.IPreparedRotation
    >;
