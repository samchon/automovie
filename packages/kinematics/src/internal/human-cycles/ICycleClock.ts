import type { IAutoMovieMotionHumanBinding } from "@automovie/interface";

import type { IPhaseRequest } from "../performance/IPhaseRequest";

export interface ICycleClock extends IAutoMovieMotionHumanBinding.ICycle {
  readonly sequence: IPhaseRequest["sequence"];
  readonly local: ReadonlySet<string>;
  readonly published: ReadonlySet<string>;
  readonly successor: string;
}
