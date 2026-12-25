import type {
  IAutoMovieGarmentMeasurements,
  IAutoMovieGarmentSection,
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { garmentProfileWearer } from "../../../internal/garment-wearer/garmentProfileWearer";
import { garmentWearer } from "../../../internal/garment-wearer/garmentWearer";
import { garmentWearerSection } from "../../../internal/garment-wearer/garmentWearerSection";
import type { IHumanoidSurfaceProfile } from "../../../internal/humanoid-surfaces/IHumanoidSurfaceProfile";

/** Bind a cut to a prepared individual without changing appearance. */
export namespace AutoMovieHumanGarmentWearer {
  export type Result<T> = IAutoMovieResult<T, IAutoMovieGeometryError, null>;

  /** The rigid parts of a body at rest: the links of its rig that have solids, each at its place. */
  export type IRigidBody = Pick<IHumanoidSurfaceProfile, "segments">;

  /** Use the closed shells of its solids for a body of rigid parts. */
  export function profile(
    profile: IRigidBody,
  ): Result<IAutoMovieGarmentWearer> {
    return garmentProfileWearer(profile);
  }

  /** A person's own measures and the place they hang from. */
  export type IMeasurement = IAutoMovieGarmentMeasurements;

  /** Measures of the finished skin, as a tailor takes them. */
  export type IMeasures = IAutoMovieGarmentMeasurements.IMeasures;

  export interface IBinding {
    readonly neutral: IAutoMovieGarmentWearer;
    /** Query neutral sizing without instantiating a pose or fitting a garment. */
    readonly section: (
      center: IAutoMovieVector3,
    ) => Result<IAutoMovieGarmentSection>;
    /**
     * Take the measures a cut needs from the whole neutral skin. The arms must
     * hang clear of the trunk and the legs stand apart.
     */
    readonly measure: () => Result<IMeasurement>;
    /** Snapshot a matching posed surface. Prior snapshots survive instance edits. */
    readonly pose: (
      instance: IAutoMovieHumanSkinInstance,
      revision: number,
    ) => Result<IAutoMovieGarmentWearer>;
  }

  /** Retains this immutable generation. Pose revisions are local to each instance. */
  export function prepare(skin: IAutoMovieHumanPreparedSkin): Result<IBinding> {
    return garmentWearer(skin);
  }

  /** Cut one selected, closed loop across the segment whose joint is nearest to the centre. */
  export function section(
    wearer: IAutoMovieGarmentWearer,
    center: IAutoMovieVector3,
  ): Result<IAutoMovieGarmentSection> {
    return garmentWearerSection(wearer)(center);
  }
}
