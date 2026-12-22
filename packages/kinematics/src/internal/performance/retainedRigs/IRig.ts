import type { AutoMovieHumanModel } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieBodyMeasure,
  IAutoMovieModelProducts,
  IAutoMovieMotionHumanPerformer,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBones,
  IAutoMoviePhysicalProfile,
  IAutoMovieSkeleton,
  IAutoMoviePose,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";

import type { IBodyLoad } from "../../body-solve/IBodyLoad";
import type { IStepClock } from "../../human-step-over/IStepClock";
import type { IBodyGeometry } from "../IBodyGeometry";

export interface IRig {
  readonly affordances?: IAutoMovieModelProducts["affordances"];
  readonly saddleDepths?: ReadonlyMap<string, number>;
  readonly roundHandles?: ReadonlySet<string>;
  readonly attributes?: IAutoMovieMotionHumanPerformer["attributes"];
  readonly airborne?: readonly Reader.IAction["interval"][];
  /** The bodies whose weight rests on this one, and the forces that push it. */
  readonly loads?: readonly IBodyLoad[];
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
