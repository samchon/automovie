import type {
  IAutoMovieBodyMeasure,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IRig } from "../performance/retainedRigs";

export interface IAerialInput {
  readonly parts: readonly IHumanAction.Part[];
  readonly entry: Frame;
  /** The world velocity that a carried launch or a landing takes over: of the mass centre with a `spin`, of the root without. */
  readonly velocity?: IAutoMovieVector3;
  /** The world angular velocity that a carried launch takes over, radians a second. */
  readonly spin?: IAutoMovieVector3;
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
