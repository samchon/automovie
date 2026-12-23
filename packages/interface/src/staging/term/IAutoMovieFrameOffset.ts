import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieFrameReference } from "./IAutoMovieFrameReference";
import type { IAutoMovieScatter } from "./IAutoMovieScatter";

/** A frame placed in another one by a fixed transform. */
export interface IAutoMovieFrameOffset {
  /** The variant. */
  readonly type: "offset";

  /** The frame it is placed in. */
  readonly from: IAutoMovieFrameReference;

  /** This frame in `from`. */
  readonly by: IAutoMovieRigidTransform;

  /** A drawn deviation from `by`. Absent, none. */
  readonly scatter?: IAutoMovieScatter;
}
