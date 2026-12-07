import type { AutoMovieVector3Tuple, IAutoMovieHumanArmBones, IAutoMovieHumanArmJointWindows, IAutoMovieHumanArmWalk, IAutoMovieHumanSourceRealization } from "@automovie/interface";
import { humanArmWalkDefine } from "./humanArmWalkDefine";
import { humanSiteViewPartLoft } from "../../calibration/site-view-part/humanSiteViewPartLoft";


/** Loft the same normalized definition that attachment consumers can retain. */
export function humanArmWalkCreate(
  name: string,
  bones: Pick<IAutoMovieHumanArmBones.IBones, "shoulder" | "elbow" | "wrist">,
  knuckle: AutoMovieVector3Tuple,
  reach: number,
  sites: IAutoMovieHumanArmWalk.ISiteLaw[],
  joints: IAutoMovieHumanArmJointWindows,
  gap: number,
  crease?: AutoMovieVector3Tuple,
  radial?: AutoMovieVector3Tuple,
  measuring?: IAutoMovieHumanArmWalk.IMeasuring,
): IAutoMovieHumanSourceRealization {
  return humanSiteViewPartLoft(
    humanArmWalkDefine(
      name,
      bones,
      knuckle,
      reach,
      sites,
      joints,
      gap,
      crease,
      radial,
      measuring,
    ),
  );
}
