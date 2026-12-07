import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import type {
  prepareHumanFootSockets,
} from "../../foot-support/prepareHumanFootSockets";

/**
 * A foot's fixed sole: its side, the rig's heel, ball and toe sockets, and the
 * bones they and the toe datum are read on.
 */
export interface IFoot {
  side: AutoMovieHumanSide;
  frame: IAutoMovieHumanoidSurfaces.IFrame;
  ball: IAutoMovieHumanoidSurfaces.IFrame;
  toe: IAutoMovieHumanoidSurfaces.IFrame;
  heel: (bone: IAutoMovieResolvedBone) => IAutoMovieVector3;
  sole: ReturnType<typeof prepareHumanFootSockets>;
  bones: readonly AutoMovieHumanoidBone[];
  heelIndex: number;
  toesIndex: number;
}
