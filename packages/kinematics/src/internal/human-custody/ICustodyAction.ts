import type {
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";
import type { IArmTrack } from "./IArmTrack";

export interface ICustodyAction {
  readonly row: Reader.IAction;
  readonly props: IRetainedProps;
  readonly rigs: Rigs;
  readonly times: ReadonlyMap<string, number>;
  readonly arms: IArmTrack[];
  base(performer: string, instant: Reader.IInstant): Reader.ISubject | undefined;
  resolve(target: IAutoMovieMotionFrameTarget, entry: Frame, prop: string, owner: Reader.ISubject):
    IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null>;
}
