import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPutDownPlacement,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { putDownRestingDemand } from "./putDownRestingDemand";
import { preparePutDownTarget } from "./putDownTarget";
import { putDownTargetTrack } from "./putDownTargetTrack";

/*
 * What a placement asks of the grip taken earlier, as the look-ahead reads
 * it: a free placement at an authored resting attitude asks the grip to lay
 * the prop at it (`putDownRestingDemand`); a socket mount through the
 * prop's own socket asks both sockets aligned, read on a rigid receiver at
 * the placement's start. A receiver driven by an authored track is fitted
 * when its placement starts, so it asks nothing ahead; nor does a grip of
 * another prop or hand.
 */
export function humanCustodyDemands(
  ahead: IAutoMovieMotionHumanActionLaw.IAhead<IAutoMovieMotionHumanPutDownPlacement>,
): readonly IAutoMovieMotionHumanActionLaw.IDemand[] {
  const resting: IAutoMovieMotionHumanActionLaw.IDemand | undefined =
    putDownRestingDemand(ahead);
  if (resting !== undefined) return [resting];
  const via: string | undefined = ahead.params.onto?.via;
  if (
    via === undefined ||
    ahead.grip.prop !== ahead.params.prop ||
    ahead.grip.side !== (ahead.params.hand ?? "right")
  )
    return [];
  if (putDownTargetTrack(ahead, ahead.params.onto!.prop) !== undefined)
    return [];
  const destination: IAutoMovieRigidTransform = preparePutDownTarget(ahead)(
    (): IAutoMoviePose =>
      prepareResolveHumanPosture(ahead.body)(ahead.grip.posture).pose,
  )!;
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool = ahead.grip.tool({
    tip: via,
  });
  const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.parent(
    destination,
    tool.held!.frame,
  );
  return [
    {
      posture: ahead.grip.posture,
      tool,
      frame: { point: frame.position, rotation: frame.rotation },
      back: 0,
      bound: StrikingRoll.MISS,
    },
  ];
}
