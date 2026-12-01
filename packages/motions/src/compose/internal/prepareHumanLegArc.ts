import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { raiseHumanLegAnkle } from "./raiseHumanLegAnkle";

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
): (progress: number) => IAutoMovieMotionHumanFoot.IPlacement {
  const turn: (t: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
  const ankle: (t: number) => IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    from.ankle,
    to.ankle,
  );
  return (progress: number): IAutoMovieMotionHumanFoot.IPlacement => {
    const s: number = Math.min(1, Math.max(0, progress));
    return { ankle: raiseHumanLegAnkle(ankle(s), clearance, s), rotation: turn(s) };
  };
}
