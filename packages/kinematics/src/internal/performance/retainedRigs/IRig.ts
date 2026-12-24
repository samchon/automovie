import type { AutoMovieHumanModel } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieBodyMeasure,
  IAutoMovieModelProducts,
  IAutoMovieMotionHumanPerformer,
  IAutoMoviePhysicalProfile,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IStepClock } from "../../human-step-over/IStepClock";
import type { IBodyGeometry } from "../IBodyGeometry";

export interface IRig {
  readonly affordances?: IAutoMovieModelProducts["affordances"];
  readonly saddleDepths?: ReadonlyMap<string, number>;
  readonly roundHandles?: ReadonlySet<string>;
  readonly attributes?: IAutoMovieMotionHumanPerformer["attributes"];
  readonly airborne?: readonly Reader.IAction["interval"][];
  readonly steps?: readonly { action: Reader.IAction; clock: IStepClock }[];
  readonly measures?: ReadonlyMap<keyof IAutoMovieBodyMeasure, number>;
  readonly stature?: number;
  readonly hipHeight?: number;
  readonly human?: boolean;
  readonly skeleton?: IAutoMovieSkeleton;
  readonly resolve?: (pose: IAutoMoviePose) => IAutoMovieResolvedBones;
  readonly geometry?: IBodyGeometry;
  readonly segments?: IAutoMovieModelProducts.IHumanSegments;
  readonly profile?: IAutoMoviePhysicalProfile;
  readonly parents: ReadonlyMap<Bone, Bone | null>;
  readonly sites: ReadonlyMap<string, { bone: Bone; frame: Frame }>;
  readonly display?: ReturnType<typeof AutoMovieHumanModel.prepareDisplay>;
}
