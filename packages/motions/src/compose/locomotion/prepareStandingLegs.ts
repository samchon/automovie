import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { standingLegs } from "./standingLegs";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";
import { humanFramePreparePoint } from "../../posture/internal/humanFramePreparePoint";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";
import { STAND_TOE_OUT } from "./STAND_TOE_OUT";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";

/*
 * Prepare a standing body's two toe-out headings and metatarsophalangeal
 * contacts for one fixed yaw. Each query places the knees from its current root
 * and reads its supplied world-metre ankle targets.
 * Parameter body: The unchanged body of this stance.
 * Parameter yaw: Its fixed heading, degrees about +Y.
 * Returns: A fresh pair of planted leg goals for a root and two ankle points.
 */
export function prepareStandingLegs(
  body: IAutoMovieMotionHumanBody,
  yaw: number,
): (
  root: IAutoMovieVector3,
  feet: Record<AutoMovieHumanSide, IAutoMovieVector3>,
) => IAutoMovieMotionHumanPosture["limbs"] {
  /*
   * Fixed heading rotation and body-local contact of one side.
   */
  function foot(side: AutoMovieHumanSide): IFootResult {
    const heading: number =
      yaw + (side === "left" ? STAND_TOE_OUT : -STAND_TOE_OUT);
    const rest: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
      humanFramePreparePoint(
        yaw,
        body.rest[AutoMovieEngineBoneIndex[`${side}LowerLeg`]]!,
      );
    const ahead: (origin: IAutoMovieVector3) => IAutoMovieVector3 =
      humanFramePreparePoint(heading, { x: 0, y: 0, z: 1 });
    return {
      yaw: heading,
      rotation: humanFrameTurn(heading),
      contact: humanFootOffset(body, side, "mtp"),
      knee: (root: IAutoMovieVector3): IAutoMovieVector3 => ahead(rest(root)),
    };
  }
  const fixed: Record<AutoMovieHumanSide, ReturnType<typeof foot>> = {
    left: foot("left"),
    right: foot("right"),
  };
  return (
    root: IAutoMovieVector3,
    feet: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  ): IAutoMovieMotionHumanPosture["limbs"] =>
    standingLegs(body, root, yaw, feet, STAND_TOE_OUT, fixed);
}

interface IFootResult {
  yaw: number;
  rotation: IAutoMovieQuaternion;
  contact: IAutoMovieVector3;
  knee: (root: IAutoMovieVector3) => IAutoMovieVector3;
}
