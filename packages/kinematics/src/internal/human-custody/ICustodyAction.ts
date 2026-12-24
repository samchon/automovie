import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieMotionFrameTarget,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { prepareHandlebars } from "../human-ride/prepareHandlebars";
import type { IRetainedProps } from "../performance/retainedProps";
import type { Rigs } from "../performance/retainedRigs";
import type { IArmTrack } from "./IArmTrack";
import type { IFrameKey } from "./IFrameKey";

export interface ICustodyAction {
  readonly handlebars?: ReturnType<typeof prepareHandlebars>;
  readonly row: Reader.IAction;
  readonly bearing?: string;
  readonly rowing?: { readonly hull: string; readonly seat: string };
  readonly props: IRetainedProps;
  readonly rigs: Rigs;
  readonly times: ReadonlyMap<string, number>;
  readonly arms: IArmTrack[];
  readonly solvedSpins?: Map<object, number>;
  base(
    performer: string,
    instant: Reader.IInstant,
  ): Reader.ISubject | undefined;
  moving(target: IAutoMovieMotionFrameTarget): boolean;
  mountRests?(
    carrier: string,
    site: string,
    start: number,
    end: number,
  ): boolean;
  futureKeys?(
    prop: string,
    side: AutoMovieHumanSide,
    carryLocal?: IFrameKey,
  ): readonly IFrameKey[];
  resolve(target: IAutoMovieMotionFrameTarget, entry: Frame, prop: string, owner: Reader.ISubject, time: number):
    IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null>;
}
