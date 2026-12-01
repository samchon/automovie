import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { StrikingBody } from "../../striking/internal/StrikingBody";
import { humanFootSockets } from "../../posture/internal/humanFootSockets";
import type { AutoMovieHumanoidBone, IAutoMovieResolvedBone } from "@automovie/interface";

/*
 * The pelvis's place that keeps a standing entry's bearing sockets where they
 * are: the mean of a posture's two bearing sockets at root zero, less the
 * pelvis's offset under its heading.
 *
 * Part of `lieDown.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `pelvisOf`.
 */
export function lieDownPelvis(
  prepared: ILieDownPelvisPrepared,
): (
  posed: IAutoMovieMotionHumanPosture,
  read: IAutoMoviePoseResolution.Getter,
  project: IAutoMovieMotionHumanPosture.Projection,
  current?: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
) => IAutoMovieVector3 {
  const { bearing, readFeet, body }: ILieDownPelvisPrepared = prepared;
  return (
    posed: IAutoMovieMotionHumanPosture,
    read: IAutoMoviePoseResolution.Getter,
    project: IAutoMovieMotionHumanPosture.Projection,
    current?: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>,
  ): IAutoMovieVector3 => {
    // Read only for a standing entry, which prepared `bearing`.
    const bearer: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.Socket> =
      bearing!;
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = current ?? readFeet(posed, read, project);
    function socket(side: AutoMovieHumanSide): IAutoMovieVector3 {
      return humanFootSockets(body, bones, side).find(
        (s: IAutoMovieMotionHumanFoot.ISocket): boolean =>
          s.socket === bearer[side],
      )!.point;
    }
    const contact: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(socket("left"), socket("right")),
      0.5,
    );
    // The bearing sockets' mean less the pelvis's offset, both at root zero.
    return AutoMovieEngineVector3.subtract(
      contact,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posed),
        body.rest.get("hips")!,
      ),
    );
  };
}

/*
 * The `pelvisOf` of `lieDown.plan`, built from what that plan prepared.
 */

/*
 * What `lieDown.plan` prepared for its `pelvisOf`.
 */
export interface ILieDownPelvisPrepared {
  /*
   * The `bearing` `lieDown.plan` prepared.
   */
  bearing:
    | Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.Socket>
    | undefined;

  /*
   * The `readFeet` `lieDown.plan` prepared.
   */
  readFeet: (
    posture: IAutoMovieMotionHumanPosture,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ) => Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone>;

  /*
   * The `body` `lieDown.plan` prepared.
   */
  body: IAutoMovieMotionHumanBody;
}
