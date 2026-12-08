import type {
  AutoMovieHumanoidBone,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IHumanMeetingBearingShapeQuery } from "./IHumanMeetingBearingShapeQuery";

export interface IHumanMeetingBearingShape {
  bone: AutoMovieHumanoidBone;
  pose: IAutoMovieRigidTransform;
  shape: IAutoMoviePhysicalShape;
  query?: IHumanMeetingBearingShapeQuery;
  bounds: ReturnType<IHumanMeetingBearingShapeQuery["bounds"]>;
}
