import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IArmTrack } from "./IArmTrack";
import type { prepareHandlebars } from "../human-ride/prepareHandlebars";

export interface ICustodyPlan {
  /** Replace an initial socket fit without mutating the source performance. */
  refineInitialGrip?(hold: Reader.ICustody, frame: Frame): void;
  readonly handlebars?: ReadonlyMap<Reader.IAction, NonNullable<ReturnType<typeof prepareHandlebars>>>;
  /** Bind transferred sockets after the reaching arms have their fitted poses. */
  attach?(reader: Reader): IAutoMovieResult<null, IAutoMovieCompilerFinding, null>;
  readonly custody: readonly Reader.ICustody[];
  readonly contacts: readonly Reader.IContact[];
  readonly goals?: readonly IGoalTrack[];
  readonly arms: readonly IArmTrack[];
  /** Contact spins already solved jointly at pickup, keyed by downstream reach stage. */
  readonly solvedSpins?: ReadonlyMap<object, number>;
  placed(id: string, instant: Reader.IInstant): Frame | null;
}
