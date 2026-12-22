import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBodyMount } from "../body-solve/IBodyMount";
import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";
import type { IArmTrack } from "./IArmTrack";
import type { prepareHandlebars } from "../human-ride/prepareHandlebars";

export interface ICustodyAction {
  readonly handlebars?: ReturnType<typeof prepareHandlebars>;
  readonly row: Reader.IAction;
  readonly bearing?: string;
  readonly rowing?: { readonly hull: string; readonly seat: string };
  readonly props: IRetainedProps;
  readonly rigs: Rigs;
  readonly times: ReadonlyMap<string, number>;
  readonly arms: IArmTrack[];
  base(performer: string, instant: Reader.IInstant): Reader.ISubject | undefined;
  /** Whether something may carry a target along, during a window where one is given. */
  moving(target: IAutoMovieMotionFrameTarget, window?: { readonly start: number; readonly end: number }): boolean;
  mountRests?(carrier: string, site: string, start: number, end: number): boolean;
  /** The bone that carries a target at a film second, null for a place that no body carries. */
  mount?(target: IAutoMovieMotionFrameTarget, second: number): IBodyMount | null;
  resolve(target: IAutoMovieMotionFrameTarget, entry: Frame, prop: string, owner: Reader.ISubject, time: number):
    IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null>;
}
