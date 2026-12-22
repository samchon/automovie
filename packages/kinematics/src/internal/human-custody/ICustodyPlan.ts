import type {
  AutoMovieHumanSide,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";
import type { IBodyLoad } from "../body-solve/IBodyLoad";
import type { IJuggleThrow } from "../hand-laws/IJuggleThrow";
import type { IWearTie } from "../human-dressing/IWearTie";
import type { DriveTravels } from "../human-drive/DriveTravels";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IArmTrack } from "./IArmTrack";
import type { IFrameKey } from "./IFrameKey";
import type { prepareHandlebars } from "../human-ride/prepareHandlebars";

export interface ICustodyPlan {
  /**
   * Choose how a hand holds a prop that it had from the start, for the first
   * places that a reach takes the prop to.
   *
   * @returns The attachment as it now is.
   */
  regrip(row: Reader.ICustody, owner: Reader.ISubject, keys: readonly IFrameKey[]):
    IAutoMovieResult<Reader.ICustody, IAutoMovieCompilerFinding, null>;
  /** What a hand's hold on a prop leaves open, for every goal that it moves the prop to. */
  grip(performer: string, side: AutoMovieHumanSide, prop: string, second: number): readonly IBodyFreedom[];
  /**
   * Attach every prop to its hand as the whole body has settled the hold, given
   * how the hand's bone has moved in its own frame. The laws keep reading the
   * attachments that they were given, so a new list comes back.
   */
  settle(chosen: (freedom: IBodyFreedom) => Frame | null): Reader.ICustody[];
  readonly handlebars?: ReadonlyMap<Reader.IAction, NonNullable<ReturnType<typeof prepareHandlebars>>>;
  /** Add the transferred sockets to the list that a reader shows, once the reaching arms have their final poses. */
  attach?(reader: Reader, settled: Reader.ICustody[]): IAutoMovieResult<null, IAutoMovieCompilerFinding, null>;
  readonly custody: readonly Reader.ICustody[];
  readonly contacts: readonly Reader.IContact[];
  readonly goals?: readonly IGoalTrack[];
  readonly arms: readonly IArmTrack[];
  /** What the worn props tie together. */
  readonly ties: readonly IWearTie[];
  /** The travels that the hands give to the joints of the props that they bend. */
  readonly bends: ReadonlyMap<string, DriveTravels>;
  /** What the pushed carriers give back to the hands on them, by performer. */
  readonly loads: ReadonlyMap<string, readonly IBodyLoad.IForce[]>;
  /** The throws of juggled patterns, for the flights between the holds. */
  readonly throws: readonly IJuggleThrow[];
  placed(id: string, instant: Reader.IInstant): Frame | null;
}
