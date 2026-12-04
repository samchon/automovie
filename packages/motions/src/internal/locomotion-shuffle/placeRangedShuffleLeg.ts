import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  prepareReadPreparedLimbFrame,
} from "../../perform/internal/prepareReadPreparedLimbFrame";
import type { IHumanLegKey } from "../../compose/prepared/IHumanLegKey";
import { prepareHumanLegTrack } from "../../compose/prepared/prepareHumanLegTrack";
import { prepareShuffleBone } from "./prepareShuffleBone";

/** Close the corrected ankle path on the pelvis fitted to that path. */
export function placeRangedShuffleLeg(
  context: IAutoMovieMotionHumanActionContext,
  root: IAutoMovieMotionHumanPreparedRoot,
  track: IAutoMovieMotionHumanPreparedLimb,
): IAutoMovieMotionHumanPreparedLimb {
  const side: AutoMovieHumanSide = track.limb === "leftLeg" ? "left" : "right";
  const read: ReturnType<typeof prepareReadPreparedLimbFrame> =
    prepareReadPreparedLimbFrame(track);
  const keys: readonly IHumanLegKey[] = [...new Set([
    track.start, ...track.position.times, track.end,
  ])].map((time: number): IHumanLegKey => {
    const { position, rotation }: IAutoMovieRigidTransform = read(time);
    return { type: "stop", time, ankle: position, rotation };
  });
  return prepareHumanLegTrack(
    context,
    { side, keys, start: track.start, end: track.end },
    {
      position: track.position,
      rotation: track.rotation,
      parent: prepareShuffleBone(
        context,
        root,
        context.body.chains[track.limb]!.parent!,
      ),
    },
  );
}
