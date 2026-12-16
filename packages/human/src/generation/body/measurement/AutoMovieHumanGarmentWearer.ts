import type {
  IAutoMovieGarmentSection, IAutoMovieGarmentWearer, IAutoMovieGeometryError,
  IAutoMovieHumanPreparedSkin, IAutoMovieHumanSkinInstance, IAutoMovieResult, IAutoMovieVector3,
} from "@automovie/interface";

import { garmentWearer } from "../../../internal/garment-wearer/garmentWearer";
import { garmentWearerSection } from "../../../internal/garment-wearer/garmentWearerSection";

/** Bind a cut to a prepared individual without changing appearance. */
export namespace AutoMovieHumanGarmentWearer {
  export type Result<T> = IAutoMovieResult<T, IAutoMovieGeometryError, null>;

  export interface IBinding {
    readonly neutral: IAutoMovieGarmentWearer;
    /** Query neutral sizing without instantiating a pose or fitting a garment. */
    readonly section: (center: IAutoMovieVector3) => Result<IAutoMovieGarmentSection>;
    /** Snapshot a matching posed surface. Prior snapshots survive instance edits. */
    readonly pose: (instance: IAutoMovieHumanSkinInstance, revision: number) => Result<IAutoMovieGarmentWearer>;
  }

  /** Retains this immutable generation. Pose revisions are local to each instance. */
  export function prepare(skin: IAutoMovieHumanPreparedSkin): Result<IBinding> {
    return garmentWearer(skin);
  }

  /** Cut one selected, closed torso loop in the wearer's local frame. */
  export function section(wearer: IAutoMovieGarmentWearer, center: IAutoMovieVector3): Result<IAutoMovieGarmentSection> {
    return garmentWearerSection(wearer, center);
  }
}
