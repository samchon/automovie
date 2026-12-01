import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareRaiseHumanLegAnkle } from "./raiseHumanLegAnkle";

/*
 * Prepare repeated actual progress reads of one fixed foot swing.
 * Parameter from: The unchanged departure placement, borrowed for this reader.
 * Parameter to: The unchanged landing placement, borrowed for this reader.
 * Parameter clearance: The unchanged greatest ankle rise, metres.
 * Returns: Fresh ankle and rotation at every actual share, clamped exactly as
 * arc.
 */
export function prepareHumanLegArc(
  from: IAutoMovieMotionHumanFoot.IPlacement,
  to: IAutoMovieMotionHumanFoot.IPlacement,
  clearance: number,
): (ratio: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const turn: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
  const ankle: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.ankle, to.ankle);
  const raised: (ankle: IAutoMovieVector3, ratio: number) => IAutoMovieVector3 =
    prepareRaiseHumanLegAnkle(clearance);
  return (ratio: number): IAutoMovieMotionHumanFoot.IPlacement => {
    const u: number = Math.min(1, Math.max(0, ratio));
    return { ankle: raised(ankle(u), u), rotation: turn(u) };
  };
}
