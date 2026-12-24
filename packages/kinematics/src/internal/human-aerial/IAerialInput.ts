import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieBodyMeasure,
  IAutoMovieJointPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";

export interface IAerialInput {
  readonly parts: readonly IHumanAction.Part[];
  readonly entry: Frame;
  readonly velocity?: IAutoMovieVector3;
  readonly pushSeconds?: number;
  readonly settleSeconds?: number;
  readonly performer?: string;
  readonly rig?: IRig;
  /** The joints of the body as it enters. */
  readonly joints?: readonly IAutoMovieJointPose[];
  readonly center?: IAutoMovieVector3;
  readonly measure?: (name: keyof IAutoMovieBodyMeasure) => number | undefined;
  readonly station?: (entity: string, site?: string) => Frame | undefined;
}
