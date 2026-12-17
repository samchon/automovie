import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanFootSockets } from "../foot-support/prepareHumanFootSockets";
import type { IFallPhysics } from "../human-reaction/fall/prepare-human-fall/IFallPhysics";
import { prepare as prepareHumanFallPrepare } from "../human-reaction/fall/prepare-human-fall/prepare";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareHumanBeneathObservation } from "../reference-frames/prepareHumanBeneathObservation";
import type { IPreparedFallAt } from "./IPreparedFallAt";

/**
 * Bind the exit posture and the drag response at the same second. The fall
 * ends where the lowest sole point of the exit posture meets the landing.
 */
export function prepareFallAt(
  context: IAutoMovieMotionHumanActionContext,
  props: IFallPhysics,
  start: number,
): IAutoMovieResult<IPreparedFallAt, IAutoMovieMotionError, IPreparedFallAt | null> {
  const entered: IAutoMovieResult<IAutoMovieMotionHumanPosture, IAutoMovieMotionError, null> =
    prepareHumanBeneathObservation(context)(start);
  if (!entered.success) return entered;
  const entry: IAutoMovieMotionHumanPosture = entered.value;
  const { body } = context;
  const bones: IAutoMovieResolvedBones = preparePoseBones(body)(
    prepareResolveHumanPosture(body)(entry).pose,
  );
  const soles: IAutoMovieMotionHumanFoot.ISocket[] = (
    ["left", "right"] as const
  ).flatMap((side: AutoMovieHumanSide) => prepareHumanFootSockets(body, side)(bones));
  const lowest: IAutoMovieVector3 = soles.reduce(
    (low: IAutoMovieMotionHumanFoot.ISocket, socket: IAutoMovieMotionHumanFoot.ISocket) =>
      socket.point.y < low.point.y ? socket : low,
  ).point;
  const fall: ReturnType<typeof prepareHumanFallPrepare> =
    prepareHumanFallPrepare(
      context,
      props,
      entry.root,
      AutoMovieCoreVector3.subtract(entry.root, lowest),
      start,
    );
  return withContactWarnings(
    fall.value === null
      ? noHumanMotionValue(fall)
      : {
          ...fall,
          value: { entry, path: fall.value },
        },
    entered,
  );
}
