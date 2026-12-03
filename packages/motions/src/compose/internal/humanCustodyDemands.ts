import { AutoMovieEngineRigidTransform } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanPutDownPlacement,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { StrikingRoll } from "../../striking/internal/StrikingRoll";
import { preparePutDownRestingDemand } from "./preparePutDownRestingDemand";
import { preparePutDownSocketTarget } from "./putDownTarget";
import { putDownTargetTrack } from "./putDownTargetTrack";

/*
 * What a placement asks of the grip taken earlier, as the look-ahead reads
 * it: a free placement at an authored resting attitude asks the grip to lay
 * the prop at it (`preparePutDownRestingDemand`); a socket mount through the
 * prop's own socket asks both sockets aligned, read on a rigid receiver at
 * the earlier action's start. A receiver driven by an authored track is fitted
 * when its placement starts, so it asks nothing ahead; nor does a grip of
 * another prop or hand.
 */
export function humanCustodyDemands(
  ahead: IAutoMovieMotionHumanActionLaw.IAhead<IAutoMovieMotionHumanPutDownPlacement>,
): readonly IAutoMovieMotionHumanActionLaw.IDemand[] {
  if (
    ahead.grip.prop !== ahead.params.prop ||
    ahead.grip.side !== (ahead.params.hand ?? "right")
  )
    return [];
  return (
    prepareHumanCustodyDemands({ ...ahead, offset: ahead.time }, ahead.params)?.(
      ahead.grip,
    ) ?? []
  );
}

/*
 * Resolve the placement geometry at the earlier action's entry. The grasp
 * search then supplies only its particular hold and posture.
 */
export function prepareHumanCustodyDemands(
  context: Pick<IAutoMovieMotionHumanActionContext, "body" | "prop" | "offset">,
  params: IAutoMovieMotionHumanPutDownPlacement,
): IAutoMovieMotionHumanActionContext.Demands | undefined {
  if (params.type === "world") return preparePutDownRestingDemand(context, params);
  const onto = params.onto;
  const via = onto?.via;
  if (onto === undefined || via === undefined) return undefined;
  if (putDownTargetTrack(context, onto.prop) !== undefined) return undefined;
  const destination: IAutoMovieRigidTransform = preparePutDownSocketTarget(
    { ...context, params },
    onto,
  );
  return (grip) => {
    const tool: IAutoMovieMotionHumanStrikingHeld.ITool = grip.tool({ tip: via });
    const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareParent(
      tool.held!.frame,
    )(destination);
    return [
      {
        posture: grip.posture,
        tool,
        frame: { point: frame.position, rotation: frame.rotation },
        back: 0,
        bound: StrikingRoll.MISS,
      },
    ];
  };
}
