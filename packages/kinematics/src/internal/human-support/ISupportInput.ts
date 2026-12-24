import type {
  IAutoMovieMotionHumanBase as Base,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieAffordance,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IRig } from "../performance/retainedRigs";

export interface ISupportInput {
  readonly crossing?: IAutoMovieMotionHumanProp;
  readonly row: Reader.IAction;
  readonly root: Frame;
  readonly joints: readonly IAutoMovieJointPose[];
  readonly bones: IAutoMovieResolvedBones;
  readonly rig: IRig;
  readonly entry: readonly Reader.IContact[];
  readonly times: ReadonlyMap<string, number>;
  readonly end: number;
  station(target: NonNullable<Base.ISupportContact<string>["target"]>): {
    seat?: IAutoMovieAffordance;
    carried?: (second: number, left: boolean) => Frame;
    round?: boolean;
    material?: Reader.IContact["material"];
    frame: Frame;
    support: Reader.IContact["support"];
  } | undefined;
}
