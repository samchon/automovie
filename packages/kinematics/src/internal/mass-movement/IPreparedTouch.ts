import type { IAutoMovieRigSolid } from "@automovie/interface";
import type {
  AutoMoviePhysicsClearance,
  AutoMoviePhysicsClearancePreparing,
} from "@automovie/physics";

/** One relation's ordered solid pair and the shared shapes of its phase. */
export interface IPreparedTouch {
  readonly select: ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepareSelections>;
  /** One pose may still share the shapes of different relations. */
  readonly once?: boolean;
  pair?: {
    readonly bearer: IAutoMovieRigSolid;
    readonly borne: IAutoMovieRigSolid;
    readonly read: AutoMoviePhysicsClearance.Reader;
  };
}
